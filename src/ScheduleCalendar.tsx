import { useEffect, useMemo, useState } from "react";
import type { AgendaOccurrence } from "./types";
import { api } from "./api";
import {
  WEEKDAY_LABELS,
  localDateKey,
  monthMatrix,
  monthLabel,
  formatTime,
} from "./recurrence";

type Props = {
  /** Open a materialized instance card when its chip is clicked. */
  onOpenInstance?: (cardId: string) => void;
};

const MAX_MONTHS_AHEAD = 12;
const CHIPS_PER_DAY = 3;

function startOfMonth(d: Date): { year: number; month0: number } {
  return { year: d.getFullYear(), month0: d.getMonth() };
}

function addMonths(year: number, month0: number, delta: number): { year: number; month0: number } {
  const base = new Date(year, month0 + delta, 1);
  return { year: base.getFullYear(), month0: base.getMonth() };
}

export function ScheduleCalendar({ onOpenInstance }: Props) {
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState(() => startOfMonth(today));
  const [occurrences, setOccurrences] = useState<AgendaOccurrence[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .allOccurrences()
      .then((r) => {
        if (active) setOccurrences(r.occurrences);
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const byDay = useMemo(() => {
    const map = new Map<string, AgendaOccurrence[]>();
    for (const o of occurrences) {
      const key = localDateKey(new Date(o.at));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(o);
    }
    return map;
  }, [occurrences]);

  const weeks = monthMatrix(view.year, view.month0);
  const todayKey = localDateKey(today);

  const minView = startOfMonth(today);
  const maxView = addMonths(minView.year, minView.month0, MAX_MONTHS_AHEAD);
  const atMin = view.year === minView.year && view.month0 === minView.month0;
  const atMax = view.year === maxView.year && view.month0 === maxView.month0;

  const go = (delta: number) => setView((v) => addMonths(v.year, v.month0, delta));

  return (
    <div className="calendar">
      {error && <div className="error-banner">{error}</div>}
      <div className="calendar-toolbar">
        <button type="button" onClick={() => go(-1)} disabled={atMin} aria-label="Previous month">
          ‹
        </button>
        <strong className="calendar-title">{monthLabel(view.year, view.month0)}</strong>
        <button type="button" onClick={() => go(1)} disabled={atMax} aria-label="Next month">
          ›
        </button>
        <button type="button" onClick={() => setView(startOfMonth(today))}>
          Today
        </button>
        <span className="form-hint calendar-hint">
          {loading
            ? "Loading…"
            : `${occurrences.length} planned occurrence${occurrences.length === 1 ? "" : "s"} in the next year`}
        </span>
      </div>

      <div className="calendar-grid calendar-weekdays">
        {WEEKDAY_LABELS.map((w) => (
          <div key={w} className="calendar-weekday">
            {w}
          </div>
        ))}
      </div>

      <div className="calendar-grid">
        {weeks.flat().map((day) => {
          const key = localDateKey(day);
          const inMonth = day.getMonth() === view.month0;
          const items = byDay.get(key) || [];
          return (
            <div
              key={key}
              className={`calendar-cell ${inMonth ? "" : "muted"} ${key === todayKey ? "today" : ""}`}
            >
              <div className="calendar-daynum">{day.getDate()}</div>
              {items.slice(0, CHIPS_PER_DAY).map((o, i) => {
                const label = `${formatTime(o.at)} ${o.title}`;
                const title = `${o.title} — ${o.recurrence === "once" ? "one-off" : "recurring"}${
                  o.instanceId ? " · instance created" : " · planned"
                }`;
                return o.instanceId && onOpenInstance ? (
                  <button
                    key={`${o.scheduleId}-${o.at}-${i}`}
                    type="button"
                    className="calendar-chip created"
                    title={title}
                    onClick={() => onOpenInstance(o.instanceId!)}
                  >
                    {label}
                  </button>
                ) : (
                  <div
                    key={`${o.scheduleId}-${o.at}-${i}`}
                    className={`calendar-chip ${o.instanceId ? "created" : ""}`}
                    title={title}
                  >
                    {label}
                  </div>
                );
              })}
              {items.length > CHIPS_PER_DAY && (
                <div className="calendar-more">+{items.length - CHIPS_PER_DAY} more</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
