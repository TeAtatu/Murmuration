import { DatabaseSync } from "node:sqlite";
import { dbPath } from "./paths.js";
import type { Card, CardEvent, CardStatus, Schedule } from "./types.js";

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!db) {
    db = new DatabaseSync(dbPath());
    initSchema(db);
  }
  return db;
}

function initSchema(database: DatabaseSync) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT NOT NULL,
      role TEXT DEFAULT '',
      task_type TEXT DEFAULT '',
      assigned_agent TEXT DEFAULT '',
      model_type TEXT DEFAULT '',
      resource TEXT DEFAULT '',
      approval_mode TEXT DEFAULT 'manual',
      tags TEXT DEFAULT '[]',
      start_date TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      rejection_notes TEXT DEFAULT '',
      schedule_id TEXT DEFAULT '',
      scheduled_for TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS card_events (
      id TEXT PRIMARY KEY,
      card_id TEXT NOT NULL,
      type TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings_store (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      role TEXT DEFAULT '',
      task_type TEXT DEFAULT '',
      resource TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      recurrence TEXT DEFAULT 'once',
      cron TEXT DEFAULT '',
      timezone TEXT DEFAULT 'UTC',
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      enabled INTEGER DEFAULT 1,
      auto_run INTEGER DEFAULT 0,
      last_run_at TEXT DEFAULT '',
      next_run_at TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  migrateAddColumns(database);
}

/** Idempotently add columns introduced after the initial schema (pre-existing DBs). */
function migrateAddColumns(database: DatabaseSync) {
  const cols = new Set(
    (database.prepare("PRAGMA table_info(cards)").all() as { name: string }[]).map(
      (r) => r.name,
    ),
  );
  if (!cols.has("schedule_id")) {
    database.exec("ALTER TABLE cards ADD COLUMN schedule_id TEXT DEFAULT ''");
  }
  if (!cols.has("scheduled_for")) {
    database.exec("ALTER TABLE cards ADD COLUMN scheduled_for TEXT DEFAULT ''");
  }
}

function rowToCard(row: Record<string, unknown>): Card {
  return {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string,
    status: row.status as CardStatus,
    role: row.role as string,
    taskType: row.task_type as string,
    assignedAgent: row.assigned_agent as string,
    modelType: (row.model_type as Card["modelType"]) || "",
    resource: row.resource as string,
    approvalMode: row.approval_mode as Card["approvalMode"],
    tags: JSON.parse((row.tags as string) || "[]"),
    startDate: row.start_date as string,
    dueDate: row.due_date as string,
    rejectionNotes: row.rejection_notes as string,
    scheduleId: (row.schedule_id as string) || "",
    scheduledFor: (row.scheduled_for as string) || "",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export function listCards(status?: string): Card[] {
  const database = getDb();
  const rows = status
    ? database.prepare("SELECT * FROM cards WHERE status = ? ORDER BY updated_at DESC").all(status)
    : database.prepare("SELECT * FROM cards ORDER BY updated_at DESC").all();
  return (rows as Record<string, unknown>[]).map(rowToCard);
}

export function searchCards(q: string): Card[] {
  const needle = `%${q.toLowerCase()}%`;
  const rows = getDb()
    .prepare(
      `SELECT * FROM cards WHERE lower(title) LIKE ? OR lower(description) LIKE ? OR lower(id) LIKE ?`,
    )
    .all(needle, needle, needle);
  return (rows as Record<string, unknown>[]).map(rowToCard);
}

export function getCard(id: string): Card | null {
  const row = getDb().prepare("SELECT * FROM cards WHERE id = ?").get(id);
  return row ? rowToCard(row as Record<string, unknown>) : null;
}

export function insertCard(card: Card): void {
  getDb()
    .prepare(
      `INSERT INTO cards (id, title, description, status, role, task_type, assigned_agent, model_type,
        resource, approval_mode, tags, start_date, due_date, rejection_notes, schedule_id, scheduled_for, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      card.id,
      card.title,
      card.description,
      card.status,
      card.role,
      card.taskType,
      card.assignedAgent,
      card.modelType,
      card.resource,
      card.approvalMode,
      JSON.stringify(card.tags),
      card.startDate,
      card.dueDate,
      card.rejectionNotes,
      card.scheduleId,
      card.scheduledFor,
      card.createdAt,
      card.updatedAt,
    );
}

export function updateCard(card: Card): void {
  getDb()
    .prepare(
      `UPDATE cards SET title=?, description=?, status=?, role=?, task_type=?, assigned_agent=?,
        model_type=?, resource=?, approval_mode=?, tags=?, start_date=?, due_date=?, rejection_notes=?,
        schedule_id=?, scheduled_for=?, updated_at=?
       WHERE id=?`,
    )
    .run(
      card.title,
      card.description,
      card.status,
      card.role,
      card.taskType,
      card.assignedAgent,
      card.modelType,
      card.resource,
      card.approvalMode,
      JSON.stringify(card.tags),
      card.startDate,
      card.dueDate,
      card.rejectionNotes,
      card.scheduleId,
      card.scheduledFor,
      card.updatedAt,
      card.id,
    );
}

export function listCardsBySchedule(scheduleId: string): Card[] {
  const rows = getDb()
    .prepare("SELECT * FROM cards WHERE schedule_id = ? ORDER BY scheduled_for DESC, created_at DESC")
    .all(scheduleId);
  return (rows as Record<string, unknown>[]).map(rowToCard);
}

export function findCardByOccurrence(scheduleId: string, scheduledFor: string): Card | null {
  const row = getDb()
    .prepare("SELECT * FROM cards WHERE schedule_id = ? AND scheduled_for = ?")
    .get(scheduleId, scheduledFor);
  return row ? rowToCard(row as Record<string, unknown>) : null;
}

export function deleteCard(id: string): void {
  getDb().prepare("DELETE FROM cards WHERE id = ?").run(id);
  getDb().prepare("DELETE FROM card_events WHERE card_id = ?").run(id);
}

export function purgeByStatus(status: string): number {
  const r = getDb().prepare("DELETE FROM cards WHERE status = ?").run(status);
  return Number(r.changes ?? 0);
}

export function addEvent(event: CardEvent): void {
  getDb()
    .prepare(
      "INSERT INTO card_events (id, card_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(
      event.id,
      event.cardId,
      event.type,
      JSON.stringify(event.payload),
      event.createdAt,
    );
}

export function listEvents(cardId: string): CardEvent[] {
  const rows = getDb()
    .prepare(
      "SELECT * FROM card_events WHERE card_id = ? ORDER BY created_at DESC",
    )
    .all(cardId);
  return (rows as Record<string, unknown>[]).map((row) => ({
    id: row.id as string,
    cardId: row.card_id as string,
    type: row.type as string,
    payload: JSON.parse(row.payload as string),
    createdAt: row.created_at as string,
  }));
}

export function getSettingsJson(): string | null {
  const row = getDb().prepare("SELECT json FROM settings_store WHERE id = 1").get();
  return row ? (row as { json: string }).json : null;
}

export function saveSettingsJson(json: string): void {
  const existing = getDb().prepare("SELECT id FROM settings_store WHERE id = 1").get();
  if (existing) {
    getDb().prepare("UPDATE settings_store SET json = ? WHERE id = 1").run(json);
  } else {
    getDb().prepare("INSERT INTO settings_store (id, json) VALUES (1, ?)").run(json);
  }
}

function rowToSchedule(row: Record<string, unknown>): Schedule {
  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string) || "",
    role: (row.role as string) || "",
    taskType: (row.task_type as string) || "",
    resource: (row.resource as string) || "",
    tags: JSON.parse((row.tags as string) || "[]"),
    recurrence: (row.recurrence as Schedule["recurrence"]) || "once",
    cron: (row.cron as string) || "",
    timezone: (row.timezone as string) || "UTC",
    startDate: (row.start_date as string) || "",
    endDate: (row.end_date as string) || "",
    enabled: Number(row.enabled) === 1,
    autoRun: Number(row.auto_run) === 1,
    lastRunAt: (row.last_run_at as string) || "",
    nextRunAt: (row.next_run_at as string) || "",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export function listSchedules(): Schedule[] {
  const rows = getDb().prepare("SELECT * FROM schedules ORDER BY created_at DESC").all();
  return (rows as Record<string, unknown>[]).map(rowToSchedule);
}

export function getSchedule(id: string): Schedule | null {
  const row = getDb().prepare("SELECT * FROM schedules WHERE id = ?").get(id);
  return row ? rowToSchedule(row as Record<string, unknown>) : null;
}

export function insertSchedule(s: Schedule): void {
  getDb()
    .prepare(
      `INSERT INTO schedules (id, title, description, role, task_type, resource, tags, recurrence,
        cron, timezone, start_date, end_date, enabled, auto_run, last_run_at, next_run_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      s.id,
      s.title,
      s.description,
      s.role,
      s.taskType,
      s.resource,
      JSON.stringify(s.tags),
      s.recurrence,
      s.cron,
      s.timezone,
      s.startDate,
      s.endDate,
      s.enabled ? 1 : 0,
      s.autoRun ? 1 : 0,
      s.lastRunAt,
      s.nextRunAt,
      s.createdAt,
      s.updatedAt,
    );
}

export function updateSchedule(s: Schedule): void {
  getDb()
    .prepare(
      `UPDATE schedules SET title=?, description=?, role=?, task_type=?, resource=?, tags=?, recurrence=?,
        cron=?, timezone=?, start_date=?, end_date=?, enabled=?, auto_run=?, last_run_at=?, next_run_at=?, updated_at=?
       WHERE id=?`,
    )
    .run(
      s.title,
      s.description,
      s.role,
      s.taskType,
      s.resource,
      JSON.stringify(s.tags),
      s.recurrence,
      s.cron,
      s.timezone,
      s.startDate,
      s.endDate,
      s.enabled ? 1 : 0,
      s.autoRun ? 1 : 0,
      s.lastRunAt,
      s.nextRunAt,
      s.updatedAt,
      s.id,
    );
}

export function deleteSchedule(id: string): void {
  getDb().prepare("DELETE FROM schedules WHERE id = ?").run(id);
}
