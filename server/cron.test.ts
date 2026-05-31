import { describe, it } from "node:test";
import assert from "node:assert";
import {
  parseCron,
  isValidCron,
  nextCronOccurrence,
  cronOccurrencesBetween,
} from "./cron.js";

const iso = (ms: number) => new Date(ms).toISOString();

describe("cron parser", () => {
  it("parses a daily expression", () => {
    const f = parseCron("0 9 * * *");
    assert.deepEqual(f.minute, [0]);
    assert.deepEqual(f.hour, [9]);
    assert.equal(f.domRestricted, false);
    assert.equal(f.dowRestricted, false);
  });

  it("supports lists, ranges and steps", () => {
    const f = parseCron("*/15 9-17 * * 1-5");
    assert.deepEqual(f.minute, [0, 15, 30, 45]);
    assert.deepEqual(f.hour, [9, 10, 11, 12, 13, 14, 15, 16, 17]);
    assert.deepEqual(f.dow, [1, 2, 3, 4, 5]);
    assert.equal(f.dowRestricted, true);
  });

  it("treats day-of-week 7 as Sunday (0)", () => {
    assert.deepEqual(parseCron("0 0 * * 7").dow, [0]);
  });

  it("rejects malformed expressions", () => {
    assert.equal(isValidCron("0 9 * *"), false); // 4 fields
    assert.equal(isValidCron("60 0 * * *"), false); // minute out of range
    assert.equal(isValidCron("0 0 32 * *"), false); // day out of range
    assert.equal(isValidCron("nonsense"), false);
    assert.equal(isValidCron("0 9 * * *"), true);
  });
});

describe("nextCronOccurrence (UTC)", () => {
  it("finds the next daily 09:00 UTC fire", () => {
    const after = Date.parse("2026-01-01T08:30:00Z");
    const next = nextCronOccurrence("0 9 * * *", after, "UTC");
    assert.equal(iso(next!), "2026-01-01T09:00:00.000Z");
  });

  it("rolls over to the next day when past today's fire", () => {
    const after = Date.parse("2026-01-01T09:30:00Z");
    const next = nextCronOccurrence("0 9 * * *", after, "UTC");
    assert.equal(iso(next!), "2026-01-02T09:00:00.000Z");
  });

  it("respects weekday restriction (Mondays)", () => {
    // 2026-01-01 is a Thursday; first Monday after is 2026-01-05.
    const after = Date.parse("2026-01-01T00:00:00Z");
    const next = nextCronOccurrence("0 0 * * 1", after, "UTC");
    assert.equal(iso(next!), "2026-01-05T00:00:00.000Z");
  });

  it("returns null past the endDate bound", () => {
    const after = Date.parse("2026-01-01T10:00:00Z");
    const end = Date.parse("2026-01-01T12:00:00Z");
    const next = nextCronOccurrence("0 9 * * *", after, "UTC", end);
    assert.equal(next, null);
  });
});

describe("cronOccurrencesBetween (one-year horizon)", () => {
  it("yields one occurrence per day for a daily schedule across a year", () => {
    const from = Date.parse("2026-01-01T00:00:00Z");
    const to = Date.parse("2027-01-01T00:00:00Z");
    const occ = cronOccurrencesBetween("0 9 * * *", from, to, "UTC", 5000);
    // 365 days in 2026.
    assert.equal(occ.length, 365);
    assert.equal(iso(occ[0]), "2026-01-01T09:00:00.000Z");
  });

  it("honours the limit", () => {
    const from = Date.parse("2026-01-01T00:00:00Z");
    const to = Date.parse("2027-01-01T00:00:00Z");
    const occ = cronOccurrencesBetween("0 * * * *", from, to, "UTC", 10);
    assert.equal(occ.length, 10);
  });

  it("supports timezone-local evaluation", () => {
    // 09:00 Pacific/Auckland on 2026-01-01 (NZDT, UTC+13) == 2025-12-31T20:00Z.
    const from = Date.parse("2025-12-31T00:00:00Z");
    const to = Date.parse("2026-01-01T05:00:00Z");
    const occ = cronOccurrencesBetween("0 9 * * *", from, to, "Pacific/Auckland", 10);
    assert.equal(iso(occ[0]), "2025-12-31T20:00:00.000Z");
  });
});
