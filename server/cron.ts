/**
 * Self-contained cron recurrence engine for scheduled cards.
 *
 * Supports standard 5-field cron expressions:
 *   minute(0-59) hour(0-23) day-of-month(1-31) month(1-12) day-of-week(0-6, Sun=0; 7 also Sun)
 * Each field accepts: `*`, `a`, `a-b`, `a-b/n`, `* /n`, and comma lists of those.
 *
 * Day-of-month / day-of-week use standard cron OR semantics: when both are
 * restricted (not `*`), a date matches if either field matches.
 *
 * Occurrence times are evaluated against the wall-clock in `timezone` (IANA, e.g.
 * "Pacific/Auckland"); default "UTC". This is DST-correct because each candidate
 * absolute instant is converted to its local parts before matching.
 *
 * No external dependencies — uses Intl for timezone conversion.
 */

export interface CronFields {
  minute: number[];
  hour: number[];
  dom: number[];
  month: number[];
  dow: number[];
  domRestricted: boolean;
  dowRestricted: boolean;
}

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
/** Hard ceiling on look-ahead so a malformed/never-matching rule cannot hang. */
export const MAX_HORIZON_DAYS = 366;

function parseField(raw: string, min: number, max: number, label: string): number[] {
  const set = new Set<number>();
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (!token) throw new Error(`Empty term in ${label} field`);
    const stepSplit = token.split("/");
    if (stepSplit.length > 2) throw new Error(`Invalid step in ${label} field: "${token}"`);
    const step = stepSplit.length === 2 ? Number(stepSplit[1]) : 1;
    if (!Number.isInteger(step) || step < 1) {
      throw new Error(`Invalid step in ${label} field: "${token}"`);
    }
    const rangePart = stepSplit[0].trim();
    let lo: number;
    let hi: number;
    if (rangePart === "*") {
      lo = min;
      hi = max;
    } else if (rangePart.includes("-")) {
      const [a, b] = rangePart.split("-");
      lo = Number(a);
      hi = Number(b);
    } else {
      lo = Number(rangePart);
      hi = lo;
    }
    if (!Number.isInteger(lo) || !Number.isInteger(hi)) {
      throw new Error(`Invalid value in ${label} field: "${token}"`);
    }
    if (lo < min || hi > max || lo > hi) {
      throw new Error(`${label} value out of range (${min}-${max}): "${token}"`);
    }
    for (let v = lo; v <= hi; v += step) set.add(v);
  }
  return [...set].sort((a, b) => a - b);
}

export function parseCron(expr: string): CronFields {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new Error("Cron expression must have 5 fields: minute hour day-of-month month day-of-week");
  }
  const [m, h, dom, month, dow] = parts;
  const dowValues = parseField(dow, 0, 7, "day-of-week").map((v) => (v === 7 ? 0 : v));
  return {
    minute: parseField(m, 0, 59, "minute"),
    hour: parseField(h, 0, 23, "hour"),
    dom: parseField(dom, 1, 31, "day-of-month"),
    month: parseField(month, 1, 12, "month"),
    dow: [...new Set(dowValues)].sort((a, b) => a - b),
    domRestricted: dom.trim() !== "*",
    dowRestricted: dow.trim() !== "*",
  };
}

/** Returns true if `expr` is a valid 5-field cron expression. */
export function isValidCron(expr: string): boolean {
  try {
    parseCron(expr);
    return true;
  } catch {
    return false;
  }
}

interface LocalParts {
  minute: number;
  hour: number;
  day: number;
  month: number;
  weekday: number;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timezone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timezone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour12: false,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
    });
    formatterCache.set(timezone, fmt);
  }
  return fmt;
}

function localParts(timeMs: number, timezone: string): LocalParts {
  const parts = formatterFor(timezone).formatToParts(new Date(timeMs));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  let hour = Number(get("hour"));
  if (hour === 24) hour = 0; // some environments emit 24 for midnight
  return {
    minute: Number(get("minute")),
    hour,
    day: Number(get("day")),
    month: Number(get("month")),
    weekday: WEEKDAY_INDEX[get("weekday")] ?? 0,
  };
}

export function matchesCronParts(fields: CronFields, p: LocalParts): boolean {
  if (!fields.minute.includes(p.minute)) return false;
  if (!fields.hour.includes(p.hour)) return false;
  if (!fields.month.includes(p.month)) return false;

  const domMatch = fields.dom.includes(p.day);
  const dowMatch = fields.dow.includes(p.weekday);

  if (fields.domRestricted && fields.dowRestricted) {
    return domMatch || dowMatch;
  }
  if (fields.domRestricted) return domMatch;
  if (fields.dowRestricted) return dowMatch;
  return true;
}

/** Validate an IANA timezone, falling back to UTC if unsupported. */
export function normalizeTimezone(tz: string | undefined): string {
  const value = tz?.trim() || "UTC";
  try {
    formatterFor(value);
    return value;
  } catch {
    return "UTC";
  }
}

/**
 * First occurrence strictly after `afterMs`, or null if none within the horizon
 * (or before `endMs`). Steps minute-by-minute on absolute time, matching the
 * timezone-local wall clock for DST correctness.
 */
export function nextCronOccurrence(
  expr: string,
  afterMs: number,
  timezone = "UTC",
  endMs?: number,
): number | null {
  const fields = parseCron(expr);
  const tz = normalizeTimezone(timezone);
  const horizon = afterMs + MAX_HORIZON_DAYS * DAY_MS;
  const ceiling = endMs != null ? Math.min(endMs, horizon) : horizon;
  // Round up to the next whole minute strictly after `afterMs`.
  let t = Math.floor(afterMs / MINUTE_MS) * MINUTE_MS + MINUTE_MS;
  for (; t <= ceiling; t += MINUTE_MS) {
    if (matchesCronParts(fields, localParts(t, tz))) return t;
  }
  return null;
}

/**
 * All occurrences in (fromMs, toMs], capped at `limit` and the safety horizon.
 * Used for the upcoming-occurrences view (up to one year ahead).
 */
export function cronOccurrencesBetween(
  expr: string,
  fromMs: number,
  toMs: number,
  timezone = "UTC",
  limit = 1000,
): number[] {
  const fields = parseCron(expr);
  const tz = normalizeTimezone(timezone);
  const ceiling = Math.min(toMs, fromMs + MAX_HORIZON_DAYS * DAY_MS);
  const out: number[] = [];
  let t = Math.floor(fromMs / MINUTE_MS) * MINUTE_MS + MINUTE_MS;
  for (; t <= ceiling && out.length < limit; t += MINUTE_MS) {
    if (matchesCronParts(fields, localParts(t, tz))) out.push(t);
  }
  return out;
}
