# Configuration

## Summary

| | |
| --- | --- |
| **Component** | Configuration |
| **Area** | Settings, routing, and environment-facing setup for Murmuration |
| **REQ ID range** | `REQ-10xxxx` |

## Purpose

Requirements in this folder define how Murmuration is **configured** — the rules and data that drive agent routing and system behaviour.

Typical topics:

- Roles and task types
- Agent names and auto-assign rules
- Model type defaults (Thinking / Standard)
- Auto-approve rules
- `settings.json` and `/api/settings` behaviour

## Scope

| In scope | Out of scope |
| --- | --- |
| Settings UI and API | Board columns and drag-and-drop |
| Role → agent → model routing | Card CRUD and workflow transitions |
| Persistence of configuration | Docker / `.env` host setup (see [docker/README.md](../docker/README.md)) |

## Requirements in this folder

| ID | File | Priority | Brief |
| --- | --- | --- | --- |
| `REQ-100006` | [REQ-100006.md](./requirements/REQ-100006.md) | must | Settings API and persistence (foundation) |
| `REQ-100001` | [REQ-100001.md](./requirements/REQ-100001.md) | must | Agent identifier per role |
| `REQ-100002` | [REQ-100002.md](./requirements/REQ-100002.md) | must | Roles and task types |
| `REQ-100003` | [REQ-100003.md](./requirements/REQ-100003.md) | must | Model type per task type |
| `REQ-100004` | [REQ-100004.md](./requirements/REQ-100004.md) | must | Auto-assign toggle |
| `REQ-100005` | [REQ-100005.md](./requirements/REQ-100005.md) | must | Auto-approve per task type |
| `REQ-100007` | [REQ-100007.md](./requirements/REQ-100007.md) | must | Tabbed settings UI; resource catalog |

```mermaid
flowchart TD
  R100006[REQ-100006 Persist]
  R100001[REQ-100001 Agents]
  R100002[REQ-100002 Roles]
  R100003[REQ-100003 Model]
  R100004[REQ-100004 Auto-assign]
  R100005[REQ-100005 Auto-approve]

  R100006 --> R100001
  R100006 --> R100002
  R100002 --> R100001
  R100002 --> R100003
  R100002 --> R100005
  R100001 --> R100004
  R100003 --> R100004
```

Implement **REQ-100006** before other configuration REQs.

_Add a row when a new `REQ-*.md` file is added._

## Related documents

- [solutiondesign.md §5.4 Settings](../../solutiondesign.md#54-settings--routing-configuration) — `settings.json` shape and API
- [expectations/template-requirements.md](../expectations/template-requirements.md) — format for new requirements
- [testing/template-testscenario.md](../testing/template-testscenario.md) — test scenarios per success criterion
