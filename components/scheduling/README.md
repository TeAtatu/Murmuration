# Scheduling

## Summary

| | |
| --- | --- |
| **Component** | Scheduling |
| **Area** | One-off and recurring task schedules, occurrence materialization, and the up-to-one-year forward view |
| **REQ ID range** | `REQ-13xxxx` |

## Purpose

Requirements in this folder define **scheduled work** — how operators create
tasks that run once at a chosen time or repeat on a defined recurrence, how the
server turns occurrences into board cards, and how humans and agents see both the
schedule and each individual instance.

Typical topics:

- One-off vs recurring schedule definition (cron-style, timezone-aware)
- The scheduler that materializes due occurrences into Planned cards
- Viewing planned occurrences up to one year ahead (per schedule and global agenda)
- Linking generated card instances back to their parent schedule

## Scope

| In scope | Out of scope |
| --- | --- |
| Schedule entity, recurrence rules, timezone evaluation | Card workflow transitions (`board/`, `card/`) |
| Scheduler tick, occurrence materialization, dedupe, catch-up | Agent execution mechanics (`skill/`, relay in `docker/`) |
| Upcoming-occurrence projection and agenda views | Role/agent routing rules (`configuration/`) |
| Card `scheduleId` / `scheduledFor` linkage and schedule UI | Notifications content (Slack/wake) beyond schedule creation |

## Requirements in this folder

| ID | File | Priority | Brief |
| --- | --- | --- | --- |
| `REQ-130001` | [REQ-130001.md](./requirements/REQ-130001.md) | must | Define one-off and recurring schedules |
| `REQ-130002` | [REQ-130002.md](./requirements/REQ-130002.md) | must | Scheduler materializes due occurrences into Planned cards |
| `REQ-130003` | [REQ-130003.md](./requirements/REQ-130003.md) | must | View planned occurrences up to one year ahead |
| `REQ-130004` | [REQ-130004.md](./requirements/REQ-130004.md) | must | Link card instances to their schedule |

```mermaid
flowchart LR
  R130001[REQ-130001 Define schedules]
  R130002[REQ-130002 Materialize occurrences]
  R130003[REQ-130003 One-year view]
  R130004[REQ-130004 Instance linkage]

  R130001 --> R130002
  R130001 --> R130003
  R130002 --> R130004
  R130003 --> R130004
```

_Add a row when a new `REQ-*.md` file is added._

## Related documents

- [solutiondesign.md §5.3a Schedule entity](../../solutiondesign.md#53a-schedule-entity-one-off--recurring-tasks) — data model, engine, scheduler
- [README.md — Scheduling](../../README.md#scheduling--one-off--recurring-tasks) — product overview and API
- [board/README.md](../board/README.md) — board columns the instances land in
- [card/README.md](../card/README.md) — card fields and detail panel
- [skill/murmuration-api.md](../skill/murmuration-api.md) — schedule endpoints for agents
- [expectations/template-requirements.md](../expectations/template-requirements.md) — format for new requirements
- [testing/template-testscenario.md](../testing/template-testscenario.md) — test scenarios per success criterion
