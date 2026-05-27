# Expectations

## Summary

| | |
| --- | --- |
| **Component** | Expectations |
| **Area** | UI and services to add, view, and edit project requirement files (`REQ-*.md`) |
| **REQ ID range (this component)** | `REQ-RQxxxx` |

## Purpose

The **Expectations** component provides the ability—and a **user interface**—to **add**, **view**, and **edit** `REQ-*.md` files that capture requirement details for Murmuration.

It is the single place in the app for working with structured requirements. Users should not need to hand-edit Markdown in the repo for day-to-day changes; the UI reads and writes files that conform to [template-requirements.md](../template-requirements.md).

**Reusability:** Implementation must be project-agnostic; Murmuration-specific paths and ID rules live in [murmuration.manifest.json](../murmuration.manifest.json). See [PORTABLE.md](../PORTABLE.md).

| Action | What it means |
| --- | --- |
| **Add** | Create a new `REQ-*.md` from the template in the correct component folder |
| **View** | Open an existing requirement (read-only or preview mode) |
| **Edit** | Change requirement detail sections ([REQ-RQ0008](./requirements/REQ-RQ0008.md)); save to disk ([REQ-RQ0004](./requirements/REQ-RQ0004.md)) |

**Rule:** Every `REQ-*.md` created or updated through this UI must match the sections and conventions in [template-requirements.md](../template-requirements.md).

## Requirement file format

The template defines the canonical shape. The UI should expose (and validate) at least:

| Section | Content |
| --- | --- |
| Metadata | `ID`, `Priority`, `Owner`, `Last updated` |
| Story | `WHEN` / `I WANT` / `SO THAT` |
| Description | Main requirement text |
| Background | Optional context |
| Process flows | Optional Mermaid |
| Success criteria | `- [ ] [SC-n] …` checklist |

See [template-requirements.md](../template-requirements.md) for writing principles, examples, and the approval checklist.

## Where this component applies

Expectations manages `REQ-*.md` files under each feature component:

| Component | Path | ID pattern |
| --- | --- | --- |
| Board | [../../board/requirements/](../../board/requirements/) | `REQ-11xxxx` |
| Card | [../../card/requirements/](../../card/requirements/) | `REQ-12xxxx` |
| Configuration | [../../configuration/requirements/](../../configuration/requirements/) | `REQ-10xxxx` |
| Expectations (this UI) | `./` (this folder) | `REQ-RQxxxx` |

Filename and metadata **ID** must stay in sync (e.g. `REQ-RQ0001.md` contains `REQ-RQ0001`).

## Scope

| In scope | Out of scope |
| --- | --- |
| List, add, view, edit `REQ-*.md` in the paths above | Board, card, or configuration runtime behaviour |
| Enforce / guide structure via `template-requirements.md` | Test execution ([testing/](../../testing/)) |
| Browse by component, ID, priority, owner | Kanban, agents, Docker, `.env` |

## Requirements in this folder

Core set to build the Expectations UI. Implement in dependency order where noted.

| ID | File | Priority | Brief | Depends on |
| --- | --- | --- | --- | --- |
| `REQ-RQ0001` | [REQ-RQ0001.md](./REQ-RQ0001.md) | Must | Load manifest; list all requirements by component | — |
| `REQ-RQ0002` | [REQ-RQ0002.md](./REQ-RQ0002.md) | Must | View requirement detail (read-only) | RQ0001 |
| `REQ-RQ0003` | [REQ-RQ0003.md](./REQ-RQ0003.md) | Must | Create requirement from template | RQ0001, RQ0005 |
| `REQ-RQ0004` | [REQ-RQ0004.md](./REQ-RQ0004.md) | Must | Edit and save requirement to disk | RQ0002, RQ0005 |
| `REQ-RQ0005` | [REQ-RQ0005.md](./REQ-RQ0005.md) | Must | Validate structure and ID rules | — |
| `REQ-RQ0006` | [REQ-RQ0006.md](./REQ-RQ0006.md) | Should | Filter and search requirements index | RQ0001 |
| `REQ-RQ0007` | [REQ-RQ0007.md](./REQ-RQ0007.md) | Must | Error logging for troubleshooting | RQ0001 |
| `REQ-RQ0008` | [REQ-RQ0008.md](./REQ-RQ0008.md) | Must | Requirement detail sections + success criteria (UI, parse, validate) | RQ0002, RQ0004, RQ0005 |

```mermaid
flowchart LR
  RQ0005[REQ-RQ0005 Validate]
  RQ0001[REQ-RQ0001 List]
  RQ0002[REQ-RQ0002 View]
  RQ0003[REQ-RQ0003 Create]
  RQ0004[REQ-RQ0004 Edit]
  RQ0006[REQ-RQ0006 Search]
  RQ0007[REQ-RQ0007 Logging]
  RQ0008[REQ-RQ0008 Detail + SC]

  RQ0001 --> RQ0002
  RQ0001 --> RQ0003
  RQ0001 --> RQ0006
  RQ0002 --> RQ0004
  RQ0002 --> RQ0008
  RQ0004 --> RQ0008
  RQ0005 --> RQ0003
  RQ0005 --> RQ0004
  RQ0005 --> RQ0008
  RQ0001 -.-> RQ0005
  RQ0007 -.-> RQ0001
  RQ0007 -.-> RQ0004
```

_Add a row when a new `REQ-RQ*.md` file is added._

## Related documents

- [../template-requirements.md](../template-requirements.md) — schema for all managed `REQ-*.md` files
- [../../testing/template-testscenario.md](../../testing/template-testscenario.md) — test scenarios per success criterion
- [../../../solutiondesign.md](../../../solutiondesign.md) — development workflow
- [../README.md](../README.md) — short entry point for this component folder
- [../PORTABLE.md](../PORTABLE.md) — reuse in other projects

## Adding a requirement (for this component)

1. Copy [../template-requirements.md](../template-requirements.md) to `REQ-RQxxxx.md` in this folder.
2. Set the metadata **ID** to match the filename.
3. Add a row to the table above.
