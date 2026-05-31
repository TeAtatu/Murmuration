import type { Schedule } from "./types";

export type Frequency = "hourly" | "daily" | "weekly" | "monthly" | "custom";

export interface RecurrenceForm {
  frequency: Frequency;
  minute: number;
  hour: number;
  weekdays: number[]; // 0=Sun..6=Sat (weekly)
  monthday: number; // 1-31 (monthly)
  cron: string; // raw expression (custom, or generated preview)
}

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Build a 5-field cron string from the friendly form. */
export function formToCron(f: RecurrenceForm): string {
  switch (f.frequency) {
    case "hourly":
      return `${f.minute} * * * *`;
    case "daily":
      return `${f.minute} ${f.hour} * * *`;
    case "weekly": {
      const days = f.weekdays.length ? [...f.weekdays].sort((a, b) => a - b).join(",") : "*";
      return `${f.minute} ${f.hour} * * ${days}`;
    }
    case "monthly":
      return `${f.minute} ${f.hour} ${f.monthday} * *`;
    case "custom":
    default:
      return f.cron.trim();
  }
}

/** Best-effort parse of a cron string back into the friendly form. */
export function cronToForm(cron: string): RecurrenceForm {
  const base: RecurrenceForm = {
    frequency: "custom",
    minute: 0,
    hour: 9,
    weekdays: [1, 2, 3, 4, 5],
    monthday: 1,
    cron: cron || "0 9 * * *",
  };
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return base;
  const [m, h, dom, month, dow] = parts;
  const num = (v: string) => (/^\d+$/.test(v) ? Number(v) : null);
  const minute = num(m);
  if (minute == null || month !== "*") return base;

  if (h === "*" && dom === "*" && dow === "*") {
    return { ...base, frequency: "hourly", minute };
  }
  const hour = num(h);
  if (hour == null) return base;
  if (dom === "*" && dow === "*") {
    return { ...base, frequency: "daily", minute, hour };
  }
  if (dom === "*" && /^[0-6](,[0-6])*$/.test(dow)) {
    return {
      ...base,
      frequency: "weekly",
      minute,
      hour,
      weekdays: dow.split(",").map(Number),
    };
  }
  const monthday = num(dom);
  if (monthday != null && dow === "*") {
    return { ...base, frequency: "monthly", minute, hour, monthday };
  }
  return base;
}

/** Human-readable description of a schedule's recurrence. */
export function describeRecurrence(schedule: Schedule): string {
  if (schedule.recurrence === "once") {
    return schedule.startDate
      ? `Once on ${formatDateTime(schedule.startDate, schedule.timezone)}`
      : "One-off";
  }
  return describeCron(schedule.cron, schedule.timezone);
}

export function describeCron(cron: string, timezone = "UTC"): string {
  const f = cronToForm(cron);
  const time = `${pad(f.hour)}:${pad(f.minute)}`;
  const tz = timezone && timezone !== "UTC" ? ` ${timezone}` : " UTC";
  switch (f.frequency) {
    case "hourly":
      return `Every hour at :${pad(f.minute)}`;
    case "daily":
      return `Daily at ${time}${tz}`;
    case "weekly": {
      const days = f.weekdays.map((d) => WEEKDAY_LABELS[d]).join(", ");
      return `Weekly on ${days || "—"} at ${time}${tz}`;
    }
    case "monthly":
      return `Monthly on day ${f.monthday} at ${time}${tz}`;
    default:
      return `Cron: ${cron}`;
  }
}

export function formatDateTime(iso: string, timezone = "UTC"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone || "UTC",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d);
  } catch {
    return d.toISOString();
  }
}

/** Local YYYY-MM-DD key for bucketing occurrences into calendar day cells. */
export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Six-week (42-cell) calendar grid covering `month0` of `year`, weeks starting Sunday. */
export function monthMatrix(year: number, month0: number): Date[][] {
  const first = new Date(year, month0, 1);
  const startWeekday = first.getDay();
  const cursor = new Date(year, month0, 1 - startWeekday);
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: Date[] = [];
    for (let d = 0; d < 7; d++) {
      week.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}

export function monthLabel(year: number, month0: number): string {
  return `${MONTH_LABELS[month0]} ${year}`;
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Group occurrence ISO timestamps by "Month Year" for an agenda view. */
export function groupByMonth(
  occurrences: { at: string }[],
  timezone = "UTC",
): { label: string; items: { at: string }[] }[] {
  const groups = new Map<string, { at: string }[]>();
  for (const o of occurrences) {
    const d = new Date(o.at);
    let key: string;
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone || "UTC",
        year: "numeric",
        month: "numeric",
      }).formatToParts(d);
      const y = parts.find((p) => p.type === "year")?.value ?? "";
      const mo = Number(parts.find((p) => p.type === "month")?.value ?? "1");
      key = `${MONTH_LABELS[mo - 1]} ${y}`;
    } catch {
      key = o.at.slice(0, 7);
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(o);
  }
  return [...groups.entries()].map(([label, items]) => ({ label, items }));
}
