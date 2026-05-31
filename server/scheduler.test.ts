import { describe, it, before } from "node:test";
import assert from "node:assert";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

// Use an isolated SQLite file so the scheduler tests do not touch real data.
process.env.DB_PATH = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), "murmur-sched-")),
  "test.sqlite",
);

const { insertSchedule, getCard, listCardsBySchedule } = await import("./db.js");
const {
  occurrencesForSchedule,
  nextRunForSchedule,
  materializeOccurrence,
  runScheduleDue,
} = await import("./scheduler.js");

type Schedule = import("./types.js").Schedule;

function makeSchedule(overrides: Partial<Schedule> = {}): Schedule {
  const now = new Date().toISOString();
  return {
    id: `sched-${Math.random().toString(36).slice(2)}`,
    title: "Nightly report",
    description: "",
    role: "",
    taskType: "",
    resource: "",
    tags: [],
    recurrence: "recurring",
    cron: "0 9 * * *",
    timezone: "UTC",
    startDate: "",
    endDate: "",
    enabled: true,
    autoRun: false,
    lastRunAt: "",
    nextRunAt: "",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("scheduler occurrences", () => {
  it("lists daily occurrences within a window", () => {
    const s = makeSchedule();
    const from = Date.parse("2026-01-01T00:00:00Z");
    const to = Date.parse("2026-01-08T00:00:00Z");
    const occ = occurrencesForSchedule(s, from, to);
    assert.equal(occ.length, 7);
  });

  it("computes next run for a recurring schedule", () => {
    const s = makeSchedule();
    const after = Date.parse("2026-01-01T08:00:00Z");
    const next = nextRunForSchedule(s, after);
    assert.equal(new Date(next!).toISOString(), "2026-01-01T09:00:00.000Z");
  });

  it("fires a one-off schedule exactly once at its startDate", () => {
    const at = "2026-06-15T12:00:00.000Z";
    const s = makeSchedule({ recurrence: "once", cron: "", startDate: at });
    const from = Date.parse("2026-01-01T00:00:00Z");
    const to = Date.parse("2027-01-01T00:00:00Z");
    const occ = occurrencesForSchedule(s, from, to);
    assert.deepEqual(occ.map((m) => new Date(m).toISOString()), [at]);
  });

  it("returns no next run for a one-off already in the past", () => {
    const s = makeSchedule({
      recurrence: "once",
      cron: "",
      startDate: "2020-01-01T00:00:00.000Z",
    });
    assert.equal(nextRunForSchedule(s, Date.now()), null);
  });
});

describe("scheduler materialization", () => {
  it("creates a Planned card instance and dedupes by occurrence", () => {
    const s = makeSchedule();
    insertSchedule(s);
    const occMs = Date.parse("2026-03-01T09:00:00Z");

    const card = materializeOccurrence(s, occMs);
    assert.ok(card, "first materialization creates a card");
    assert.equal(card!.status, "Planned");
    assert.equal(card!.scheduleId, s.id);
    assert.equal(card!.scheduledFor, new Date(occMs).toISOString());

    const stored = getCard(card!.id);
    assert.equal(stored?.scheduleId, s.id);

    const dup = materializeOccurrence(s, occMs);
    assert.equal(dup, null, "second materialization is deduped");
  });

  it("backfills due occurrences and advances lastRunAt", () => {
    const s = makeSchedule({
      cron: "0 * * * *", // hourly
      lastRunAt: "2026-04-01T00:00:00.000Z",
    });
    insertSchedule(s);
    const now = Date.parse("2026-04-01T05:30:00Z");
    const created = runScheduleDue(s, now);
    // 01:00..05:00 inclusive == 5 occurrences after the 00:00 lastRun bound.
    assert.equal(created.length, 5);
    assert.ok(s.lastRunAt >= "2026-04-01T05:30:00.000Z");
    assert.equal(listCardsBySchedule(s.id).length, 5);
  });

  it("fires a one-off with a past start exactly once", () => {
    const s = makeSchedule({
      recurrence: "once",
      cron: "",
      startDate: "2026-02-02T08:00:00.000Z",
    });
    insertSchedule(s);
    const now = Date.parse("2026-02-02T09:00:00Z");
    const first = runScheduleDue(s, now);
    assert.equal(first.length, 1, "past one-off materializes on first run");
    assert.equal(first[0].scheduledFor, "2026-02-02T08:00:00.000Z");
    const second = runScheduleDue(s, now + 60_000);
    assert.equal(second.length, 0, "does not fire again");
    assert.equal(listCardsBySchedule(s.id).length, 1);
  });

  it("does not materialize while disabled", () => {
    const s = makeSchedule({ enabled: false });
    insertSchedule(s);
    const created = runScheduleDue(s, Date.now());
    assert.equal(created.length, 0);
  });
});
