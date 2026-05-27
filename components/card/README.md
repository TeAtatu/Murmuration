# Card

## Summary

| | |
| --- | --- |
| **Component** | Card |
| **Area** | Task record: fields, detail UI, and per-card actions |
| **REQ ID range** | `REQ-12xxxx` |

## Purpose

Requirements in this folder define **cards** — the unit of work on the board. They cover what data a card holds, how it is shown in the detail panel, and actions tied to one card (start, stop, approve, reject, resource, terminal).

Typical topics:

- Card fields (title, description, role, resource, dates, tags, etc.)
- Card detail panel and editing
- Resource safety gate (required before agent run)
- Per-card agent control and live terminal viewer
- Approval / rejection and audit event display on a card

## Scope

| In scope | Out of scope |
| --- | --- |
| Card model, UI, and `/api/cards` behaviour for one card | Column layout and board chrome (`board/`) |
| Card-level workflow actions (run, approve, reject) | Global settings and routing (`configuration/`) |
| Card event log and terminal output for one card | Slack notifications and relay process (see [solutiondesign.md](../../solutiondesign.md)) |

## Requirements in this folder

| ID | File | Priority | Brief |
| --- | --- | --- | --- |
| `REQ-120001` | [REQ-120001.md](./requirements/REQ-120001.md) | must | Card detail panel (view) |
| `REQ-120002` | [REQ-120002.md](./requirements/REQ-120002.md) | must | Edit and save card fields |
| `REQ-120003` | [REQ-120003.md](./requirements/REQ-120003.md) | must | Resource safety gate before run |
| `REQ-120004` | [REQ-120004.md](./requirements/REQ-120004.md) | must | Start and stop OpenClaw agent |
| `REQ-120005` | [REQ-120005.md](./requirements/REQ-120005.md) | must | Approve and reject with notes |
| `REQ-120006` | [REQ-120006.md](./requirements/REQ-120006.md) | must | Live terminal viewer |
| `REQ-120007` | [REQ-120007.md](./requirements/REQ-120007.md) | should | Card event audit log |

```mermaid
flowchart TD
  R120001[REQ-120001 Panel]
  R120002[REQ-120002 Edit]
  R120003[REQ-120003 Resource]
  R120004[REQ-120004 Run/Stop]
  R120005[REQ-120005 Approve]
  R120006[REQ-120006 Terminal]
  R120007[REQ-120007 Events]

  R120001 --> R120002
  R120001 --> R120003
  R120003 --> R120004
  R120001 --> R120005
  R120004 --> R120006
  R120001 --> R120007
```

_Add a row when a new `REQ-*.md` file is added._

## Related documents

- [solutiondesign.md §5.2 Card entity](../../solutiondesign.md#52-card-entity) — fields and types
- [solutiondesign.md §6 Resource resolution](../../solutiondesign.md#6-resource-resolution) — resource gate before agent run
- [board/README.md](../board/README.md) — columns and board layout
- [configuration/README.md](../configuration/README.md) — roles and agent routing used by cards
- [expectations/template-requirements.md](../expectations/template-requirements.md) — format for new requirements
- [testing/template-testscenario.md](../testing/template-testscenario.md) — test scenarios per success criterion
