import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import {
  listCards,
  searchCards,
  getCard,
  insertCard,
  updateCard,
  deleteCard,
  purgeByStatus,
  listEvents,
  listSchedules,
  getSchedule,
  insertSchedule,
  updateSchedule,
  deleteSchedule,
  listCardsBySchedule,
} from "./db.js";
import {
  buildSchedule,
  upcomingOccurrences,
  resolveHorizon,
} from "./scheduleService.js";
import { runScheduleDue, refreshNextRun } from "./scheduler.js";
import { loadSettings, persistSettings, validateSettings } from "./settings.js";
import { resolveResource } from "./resource.js";
import { canTransition, transitionCard } from "./workflow.js";
import {
  startAgent,
  stopAgent,
  approveCard,
  rejectCard,
  readLog,
} from "./agent.js";
import { relayHealth, isRelayConfigured } from "./relay.js";
import { handleWake } from "./wake.js";
import { activeStoragePaths } from "./storage.js";
import type { Card, CardStatus } from "./types.js";
import { CARD_STATUSES } from "./types.js";

export const router = Router();

router.get("/health", async (_req, res) => {
  const relay = isRelayConfigured() ? await relayHealth() : null;
  res.json({ status: "ok", manifest: true, relay });
});

router.get("/settings", (_req, res) => {
  res.json(loadSettings());
});

router.get("/storage", (_req, res) => {
  const settings = loadSettings();
  res.json(activeStoragePaths(settings.storage));
});

router.put("/settings", (req, res) => {
  const v = validateSettings(req.body);
  if (!v.ok) {
    res.status(400).json({ error: v.error, code: "INVALID_SETTINGS" });
    return;
  }
  persistSettings(v.settings);
  res.json(v.settings);
});

router.get("/cards", (req, res) => {
  const status = req.query.status as string | undefined;
  const q = req.query.q as string | undefined;
  const cards = q ? searchCards(q) : listCards(status);
  res.json(cards);
});

router.get("/cards/search", (req, res) => {
  const q = (req.query.q as string) || "";
  res.json(searchCards(q));
});

router.get("/cards/:id", (req, res) => {
  const card = getCard(req.params.id);
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(card);
});

router.post("/cards", (req, res) => {
  const title = (req.body?.title as string)?.trim();
  if (!title) {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const now = new Date().toISOString();
  const card: Card = {
    id: uuidv4(),
    title,
    description: (req.body?.description as string) || "",
    status: "Planned",
    role: (req.body?.role as string) || "",
    taskType: (req.body?.taskType as string) || "",
    assignedAgent: "",
    modelType: "",
    resource: (req.body?.resource as string) || "",
    approvalMode: "manual",
    tags: [],
    startDate: "",
    dueDate: "",
    rejectionNotes: "",
    scheduleId: "",
    scheduledFor: "",
    createdAt: now,
    updatedAt: now,
  };
  insertCard(card);
  res.status(201).json(card);
});

router.patch("/cards/:id", (req, res) => {
  const card = getCard(req.params.id);
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  const body = req.body as Partial<Card> & { status?: CardStatus };
  if (body.status && body.status !== card.status) {
    if (!canTransition(card.status, body.status)) {
      res.status(400).json({
        error: `Invalid transition ${card.status} → ${body.status}`,
        code: "INVALID_TRANSITION",
      });
      return;
    }
    try {
      transitionCard(card, body.status);
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : String(e) });
      return;
    }
  }
  if (body.title !== undefined) {
    const t = body.title.trim();
    if (!t) {
      res.status(400).json({ error: "title cannot be empty" });
      return;
    }
    card.title = t;
  }
  if (body.description !== undefined) card.description = body.description;
  if (body.role !== undefined) card.role = body.role;
  if (body.taskType !== undefined) card.taskType = body.taskType;
  if (body.resource !== undefined) card.resource = body.resource;
  if (body.tags !== undefined) card.tags = body.tags;
  if (body.startDate !== undefined) card.startDate = body.startDate;
  if (body.dueDate !== undefined) card.dueDate = body.dueDate;
  card.updatedAt = new Date().toISOString();
  updateCard(card);
  res.json(card);
});

router.delete("/cards/:id", (req, res) => {
  deleteCard(req.params.id);
  res.json({ ok: true });
});

router.post("/cards/purge", (req, res) => {
  const status = req.query.status as string;
  if (!status) {
    res.status(400).json({ error: "status query required" });
    return;
  }
  const n = purgeByStatus(status);
  res.json({ deleted: n });
});

router.post("/cards/:id/run", async (req, res) => {
  const card = getCard(req.params.id);
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  if (!resolveResource(card)) {
    res.status(400).json({ error: "Resource is required", code: "RESOURCE_REQUIRED" });
    return;
  }
  try {
    const updated = await startAgent(card);
    res.json(updated);
  } catch (e) {
    const err = e as Error & { code?: string };
    if (err.code === "RESOURCE_REQUIRED") {
      res.status(400).json({ error: err.message, code: "RESOURCE_REQUIRED" });
      return;
    }
    if (err.code === "RELAY_UNREACHABLE") {
      res.status(503).json({ error: err.message, code: "RELAY_UNREACHABLE" });
      return;
    }
    res.status(500).json({ error: err.message });
  }
});

router.post("/cards/:id/stop", async (req, res) => {
  const card = await stopAgent(req.params.id);
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(card);
});

router.post("/cards/:id/approve", (req, res) => {
  const card = approveCard(req.params.id);
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(card);
});

router.post("/cards/:id/reject", (req, res) => {
  try {
    const notes = (req.body?.notes as string) || "";
    const card = rejectCard(req.params.id, notes);
    if (!card) {
      res.status(404).json({ error: "Card not found" });
      return;
    }
    res.json(card);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : String(e) });
  }
});

router.get("/cards/:id/terminal", (req, res) => {
  const lines = parseInt((req.query.lines as string) || "200", 10);
  res.type("text/plain").send(readLog(req.params.id, lines));
});

router.get("/cards/:id/logs", (req, res) => {
  res.json(listEvents(req.params.id));
});

// === Schedules (one-off and recurring task templates) ===

router.get("/schedules", (_req, res) => {
  const now = Date.now();
  const schedules = listSchedules().map((s) => refreshNextRun(s, now));
  res.json(schedules);
});

router.post("/schedules", (req, res) => {
  const v = buildSchedule(req.body);
  if (!v.ok) {
    res.status(400).json({ error: v.error, code: "INVALID_SCHEDULE" });
    return;
  }
  insertSchedule(v.schedule);
  // Fire any occurrence already due (e.g. a one-off with a past/now start).
  runScheduleDue(v.schedule);
  res.status(201).json(getSchedule(v.schedule.id) ?? v.schedule);
});

router.get("/schedules/:id", (req, res) => {
  const schedule = getSchedule(req.params.id);
  if (!schedule) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  res.json(refreshNextRun(schedule));
});

router.patch("/schedules/:id", (req, res) => {
  const existing = getSchedule(req.params.id);
  if (!existing) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  const v = buildSchedule(req.body, existing);
  if (!v.ok) {
    res.status(400).json({ error: v.error, code: "INVALID_SCHEDULE" });
    return;
  }
  updateSchedule(v.schedule);
  res.json(v.schedule);
});

router.delete("/schedules/:id", (req, res) => {
  if (!getSchedule(req.params.id)) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  deleteSchedule(req.params.id);
  res.json({ ok: true });
});

router.get("/schedules/:id/occurrences", (req, res) => {
  const schedule = getSchedule(req.params.id);
  if (!schedule) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  const now = Date.now();
  const until = resolveHorizon(req.query.until as string | undefined, now);
  const limit = Math.min(parseInt((req.query.limit as string) || "1000", 10) || 1000, 5000);
  res.json({
    scheduleId: schedule.id,
    timezone: schedule.timezone,
    horizon: new Date(until).toISOString(),
    occurrences: upcomingOccurrences(schedule, until, limit, now),
  });
});

router.get("/schedules/:id/instances", (req, res) => {
  if (!getSchedule(req.params.id)) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  res.json(listCardsBySchedule(req.params.id));
});

router.post("/schedules/:id/run-now", (req, res) => {
  const schedule = getSchedule(req.params.id);
  if (!schedule) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  const created = runScheduleDue(schedule);
  res.json({ created: created.length, cards: created });
});

// Global agenda: upcoming occurrences across all schedules (up to one year).
router.get("/occurrences", (req, res) => {
  const now = Date.now();
  const until = resolveHorizon(req.query.until as string | undefined, now);
  const perSchedule = Math.min(
    parseInt((req.query.limit as string) || "500", 10) || 500,
    2000,
  );
  const items = listSchedules()
    .filter((s) => s.enabled)
    .flatMap((s) =>
      upcomingOccurrences(s, until, perSchedule, now).map((o) => ({
        scheduleId: s.id,
        title: s.title,
        role: s.role,
        resource: s.resource,
        recurrence: s.recurrence,
        timezone: s.timezone,
        at: o.at,
        instanceId: o.instanceId,
      })),
    )
    .sort((a, b) => a.at.localeCompare(b.at));
  res.json({ horizon: new Date(until).toISOString(), occurrences: items });
});

router.post("/wake", (req, res) => {
  const result = handleWake(req.body);
  if (!result.ok) {
    res.status(result.error === "Card not found" ? 404 : 400).json({
      error: result.error,
      code: "WAKE_REJECTED",
    });
    return;
  }
  res.json({ ok: true, card: result.card, event: req.body?.event });
});

export { CARD_STATUSES };
