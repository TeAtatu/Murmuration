import { v4 as uuidv4 } from "uuid";
import type { Schedule } from "./types.js";
import { isValidCron, normalizeTimezone, MAX_HORIZON_DAYS } from "./cron.js";
import { findCardByOccurrence } from "./db.js";
import { occurrencesForSchedule, refreshNextRun } from "./scheduler.js";

const DAY_MS = 86_400_000;

export interface OccurrenceDTO {
  /** ISO datetime of the occurrence. */
  at: string;
  /** Id of the materialized card instance, if one already exists. */
  instanceId: string | null;
}

type Validated = { ok: true; schedule: Schedule } | { ok: false; error: string };

function isoOrEmpty(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : value;
}

/**
 * Build and validate a Schedule from a request body. When `existing` is given,
 * unspecified fields are inherited (PATCH semantics); otherwise defaults apply.
 */
export function buildSchedule(body: unknown, existing?: Schedule): Validated {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Body must be an object" };
  }
  const b = body as Record<string, unknown>;
  const now = new Date().toISOString();

  const title = (b.title as string)?.trim() ?? existing?.title ?? "";
  if (!title) return { ok: false, error: "title is required" };

  const recurrence = (b.recurrence as string) ?? existing?.recurrence ?? "once";
  if (recurrence !== "once" && recurrence !== "recurring") {
    return { ok: false, error: "recurrence must be 'once' or 'recurring'" };
  }

  const cron = ((b.cron as string) ?? existing?.cron ?? "").trim();
  if (recurrence === "recurring") {
    if (!cron) return { ok: false, error: "cron is required for recurring schedules" };
    if (!isValidCron(cron)) {
      return { ok: false, error: `Invalid cron expression: "${cron}"` };
    }
  }

  const startDate = b.startDate !== undefined ? isoOrEmpty(b.startDate) : (existing?.startDate ?? "");
  if (startDate === null) return { ok: false, error: "startDate must be an ISO datetime" };
  const endDate = b.endDate !== undefined ? isoOrEmpty(b.endDate) : (existing?.endDate ?? "");
  if (endDate === null) return { ok: false, error: "endDate must be an ISO datetime" };

  if (recurrence === "once" && !startDate) {
    return { ok: false, error: "startDate is required for one-off schedules" };
  }
  if (startDate && endDate && Date.parse(endDate) <= Date.parse(startDate)) {
    return { ok: false, error: "endDate must be after startDate" };
  }

  const tags = Array.isArray(b.tags)
    ? (b.tags as unknown[]).map((t) => String(t).trim()).filter(Boolean)
    : (existing?.tags ?? []);

  const schedule: Schedule = {
    id: existing?.id ?? uuidv4(),
    title,
    description: (b.description as string) ?? existing?.description ?? "",
    role: (b.role as string) ?? existing?.role ?? "",
    taskType: (b.taskType as string) ?? existing?.taskType ?? "",
    resource: (b.resource as string) ?? existing?.resource ?? "",
    tags,
    recurrence,
    cron,
    timezone: normalizeTimezone((b.timezone as string) ?? existing?.timezone),
    startDate: startDate || "",
    endDate: endDate || "",
    enabled: b.enabled !== undefined ? Boolean(b.enabled) : (existing?.enabled ?? true),
    autoRun: b.autoRun !== undefined ? Boolean(b.autoRun) : (existing?.autoRun ?? false),
    lastRunAt: existing?.lastRunAt ?? "",
    nextRunAt: existing?.nextRunAt ?? "",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  refreshNextRun(schedule);
  return { ok: true, schedule };
}

/** Clamp a requested look-ahead window to the one-year safety horizon. */
export function resolveHorizon(untilParam: string | undefined, nowMs = Date.now()): number {
  const maxMs = nowMs + MAX_HORIZON_DAYS * DAY_MS;
  if (!untilParam) return maxMs;
  const parsed = Date.parse(untilParam);
  if (Number.isNaN(parsed)) return maxMs;
  return Math.min(parsed, maxMs);
}

/** Upcoming occurrences for a schedule, annotated with any existing instance id. */
export function upcomingOccurrences(
  schedule: Schedule,
  untilMs: number,
  limit: number,
  nowMs = Date.now(),
): OccurrenceDTO[] {
  const times = occurrencesForSchedule(schedule, nowMs - 1, untilMs, limit);
  return times.map((ms) => {
    const at = new Date(ms).toISOString();
    const instance = findCardByOccurrence(schedule.id, at);
    return { at, instanceId: instance ? instance.id : null };
  });
}
