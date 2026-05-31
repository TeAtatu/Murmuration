import { v4 as uuidv4 } from "uuid";
import type { Card, Schedule } from "./types.js";
import {
  insertCard,
  updateSchedule,
  listSchedules,
  findCardByOccurrence,
} from "./db.js";
import { applyRouting, loadSettings } from "./settings.js";
import { startAgent } from "./agent.js";
import {
  cronOccurrencesBetween,
  nextCronOccurrence,
  MAX_HORIZON_DAYS,
} from "./cron.js";

const DAY_MS = 86_400_000;
const DEFAULT_OCCURRENCE_LIMIT = 1000;
/** Cap how many missed occurrences are backfilled after downtime. */
const MAX_CATCHUP = 25;
const TICK_MS = Number(process.env.SCHEDULER_TICK_MS || 30_000);

function toMs(iso: string): number | null {
  if (!iso?.trim()) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

/**
 * Occurrence timestamps (ms) for a schedule within (fromMs, toMs], capped at
 * `limit` and the one-year safety horizon. Honours startDate/endDate bounds.
 */
export function occurrencesForSchedule(
  schedule: Schedule,
  fromMs: number,
  untilMs: number,
  limit = DEFAULT_OCCURRENCE_LIMIT,
): number[] {
  const startBound = toMs(schedule.startDate);
  const endBound = toMs(schedule.endDate);
  const lower = Math.max(fromMs, startBound ?? fromMs);
  let upper = untilMs;
  if (endBound != null) upper = Math.min(upper, endBound);
  if (upper < lower) return [];

  if (schedule.recurrence === "once") {
    const at = startBound;
    if (at == null) return [];
    return at > fromMs && at <= upper ? [at] : [];
  }

  if (!schedule.cron?.trim()) return [];
  try {
    return cronOccurrencesBetween(
      schedule.cron,
      lower,
      upper,
      schedule.timezone,
      limit,
    );
  } catch {
    return [];
  }
}

/** Next occurrence (ms) strictly after `afterMs`, or null. */
export function nextRunForSchedule(schedule: Schedule, afterMs: number): number | null {
  if (!schedule.enabled) return null;
  const startBound = toMs(schedule.startDate);
  const endBound = toMs(schedule.endDate) ?? undefined;

  if (schedule.recurrence === "once") {
    if (startBound == null) return null;
    if (startBound <= afterMs) return null;
    if (endBound != null && startBound > endBound) return null;
    return startBound;
  }

  if (!schedule.cron?.trim()) return null;
  // Cron occurrences never fire before the schedule's startDate anchor.
  const after = startBound != null ? Math.max(afterMs, startBound - 1) : afterMs;
  try {
    return nextCronOccurrence(schedule.cron, after, schedule.timezone, endBound);
  } catch {
    return null;
  }
}

/** Recompute and persist the cached nextRunAt for a schedule. */
export function refreshNextRun(schedule: Schedule, nowMs = Date.now()): Schedule {
  const next = nextRunForSchedule(schedule, nowMs);
  schedule.nextRunAt = next != null ? new Date(next).toISOString() : "";
  return schedule;
}

function buildInstance(schedule: Schedule, occurrenceMs: number): Card {
  const now = new Date().toISOString();
  const card: Card = {
    id: uuidv4(),
    title: schedule.title,
    description: schedule.description,
    status: "Planned",
    role: schedule.role,
    taskType: schedule.taskType,
    assignedAgent: "",
    modelType: "",
    resource: schedule.resource,
    approvalMode: "manual",
    tags: [...schedule.tags],
    startDate: new Date(occurrenceMs).toISOString(),
    dueDate: "",
    rejectionNotes: "",
    scheduleId: schedule.id,
    scheduledFor: new Date(occurrenceMs).toISOString(),
    createdAt: now,
    updatedAt: now,
  };
  try {
    applyRouting(card, loadSettings());
  } catch {
    /* routing is best-effort; card still lands in Planned */
  }
  return card;
}

/**
 * Create a Planned card instance for a single occurrence, deduped by
 * (scheduleId, scheduledFor). Returns the created card, or null if it already
 * exists. When the schedule is autoRun and a resource is set, the agent starts.
 */
export function materializeOccurrence(schedule: Schedule, occurrenceMs: number): Card | null {
  const scheduledFor = new Date(occurrenceMs).toISOString();
  if (findCardByOccurrence(schedule.id, scheduledFor)) return null;
  const card = buildInstance(schedule, occurrenceMs);
  insertCard(card);
  if (schedule.autoRun && card.resource?.trim()) {
    void startAgent(card).catch(() => {
      /* relay/agent errors must not break the scheduler tick */
    });
  }
  return card;
}

/** Materialize any occurrences due since the schedule last ran, up to now. */
export function runScheduleDue(schedule: Schedule, nowMs = Date.now()): Card[] {
  if (!schedule.enabled) {
    refreshNextRun(schedule, nowMs);
    updateSchedule(schedule);
    return [];
  }

  const created: Card[] = [];
  if (schedule.recurrence === "once") {
    // A one-off fires a single time at startDate (incl. past starts on first
    // run); dedupe by occurrence guarantees it only ever materializes once.
    const at = toMs(schedule.startDate);
    if (at != null && at <= nowMs) {
      const card = materializeOccurrence(schedule, at);
      if (card) created.push(card);
    }
  } else {
    // Recurring: catch up occurrences since the last run, but never backfill
    // before the schedule existed.
    const lastMs = toMs(schedule.lastRunAt) ?? toMs(schedule.createdAt) ?? nowMs - 60_000;
    for (const occMs of occurrencesForSchedule(schedule, lastMs, nowMs, MAX_CATCHUP)) {
      const card = materializeOccurrence(schedule, occMs);
      if (card) created.push(card);
    }
  }

  schedule.lastRunAt = new Date(nowMs).toISOString();
  refreshNextRun(schedule, nowMs);
  schedule.updatedAt = new Date(nowMs).toISOString();
  updateSchedule(schedule);
  return created;
}

/** One scheduler pass over all schedules. Returns total cards created. */
export function tick(nowMs = Date.now()): number {
  let total = 0;
  for (const schedule of listSchedules()) {
    try {
      total += runScheduleDue(schedule, nowMs).length;
    } catch {
      /* keep processing other schedules */
    }
  }
  return total;
}

let timer: NodeJS.Timeout | null = null;

export function startScheduler(): void {
  if (timer) return;
  // Run once on boot to catch up, then on the tick interval.
  try {
    tick();
  } catch {
    /* ignore boot-time errors */
  }
  timer = setInterval(() => {
    try {
      tick();
    } catch {
      /* swallow; next tick retries */
    }
  }, TICK_MS);
  if (typeof timer.unref === "function") timer.unref();
}

export function stopScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

export { MAX_HORIZON_DAYS, DAY_MS };
