# Test scenario: Schedules opens on a calendar view

| Field | Value |
| --- | --- |
| **Covers** | [REQ-130003](../../scheduling/requirements/REQ-130003.md) SC-7, SC-8 |
| **Type** | `e2e` |
| **Last run** | 2026-05-31 (in-browser, dev server) — PASS |

## Why

The **Schedules** button is expected to present a **calendar** of planned work,
not a task-creation form. This scenario guards that the calendar is the default
view and that it plots the full one-year occurrence horizon.

## Preconditions

- Board loaded at `/`.
- One enabled daily recurring schedule exists:
  `POST /api/schedules { title: "Daily standup", recurrence: "recurring", cron: "0 9 * * *", timezone: "Pacific/Auckland", enabled: true }`.

## Steps

1. Click **Schedules** in the board header.
2. Observe the first view that renders.
3. Read the occurrence-count hint in the calendar toolbar.
4. Click **›** (next month) and inspect day cells.
5. Confirm **‹** (previous month) is disabled while on the current month.
6. Click **Today** and confirm the grid returns to the current month.

## Expected result

- The Schedules modal opens on the **Calendar** tab (a month grid with Sun–Sat
  headers); **no** create/edit form is shown.
- The toolbar hint reads ~**366 planned occurrences in the next year**.
- The next month shows a `09:00 Daily…` chip on every day (timezone-aware).
- **‹** is disabled on the current month; navigation is bounded to the next 12 months.
- A materialized occurrence (one with a card) is styled distinctly from a planned
  one, and clicking a materialized chip opens its card.

## Implementation references

- `src/ScheduleCalendar.tsx` — month grid, navigation bounds, day bucketing.
- `src/SchedulesModal.tsx` — Calendar/Manage toggle, default `topView = "calendar"`.
- `src/recurrence.ts` — `monthMatrix`, `localDateKey`, `monthLabel`, `formatTime`.
- API: `GET /api/occurrences` via `api.allOccurrences()`.
