# Board

## Summary

| | |
| --- | --- |
| **Component** | Board |
| **Area** | Kanban layout, columns, and workflow overview for all cards |
| **REQ ID range** | `REQ-11xxxx` |

## Purpose

Requirements in this folder define the **board** — how cards are laid out in columns and how users see overall workflow status. This is the main dashboard view, not individual card fields (`card/`) or system routing rules (`configuration/`).

Typical topics:

- Column layout and status labels
- Board-level navigation and display (including always-on / TV layout)
- Moving cards between columns (where it affects the board, not card data model)
- Bulk board actions (purge, archive, export) — future REQs

## Scope

| In scope | Out of scope |
| --- | --- |
| Columns, headers, and board chrome | Card field definitions and detail panel (`card/`) |
| Which statuses appear as columns | Role, agent, and auto-approve settings (`configuration/`) |
| Board-wide layout and responsiveness | OpenClaw relay, Docker, `.env` (see [README](../../README.md)) |

## Requirements in this folder

| ID | File | Priority | Brief |
| --- | --- | --- | --- |
| `REQ-110001` | [REQ-110001.md](./requirements/REQ-110001.md) | must | Seven workflow columns |
| `REQ-110002` | [REQ-110002.md](./requirements/REQ-110002.md) | must | Card tiles with title, role, resource hint |
| `REQ-110003` | [REQ-110003.md](./requirements/REQ-110003.md) | must | Create card into Planned |
| `REQ-110004` | [REQ-110004.md](./requirements/REQ-110004.md) | must | Move card between columns (valid transitions) |
| `REQ-110005` | [REQ-110005.md](./requirements/REQ-110005.md) | should | Always-on / TV-friendly layout |

```mermaid
flowchart LR
  R110001[REQ-110001 Columns]
  R110002[REQ-110002 Tiles]
  R110003[REQ-110003 Create]
  R110004[REQ-110004 Move]
  R110005[REQ-110005 TV layout]

  R110001 --> R110002
  R110002 --> R110003
  R110002 --> R110004
  R110001 --> R110005
```

_Add a row when a new `REQ-*.md` file is added._

## Related documents

- [solutiondesign.md §5.1 Card status workflow](../../solutiondesign.md#51-card-status-workflow) — target workflow and status enum
- [card/README.md](../card/README.md) — requirements for a single card
- [configuration/README.md](../configuration/README.md) — routing and settings
- [expectations/template-requirements.md](../expectations/template-requirements.md) — format for new requirements
- [testing/template-testscenario.md](../testing/template-testscenario.md) — test scenarios per success criterion
