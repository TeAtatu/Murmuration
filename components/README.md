# Murmuration components

Requirements-driven structure for building Murmuration. **No application code yet** — this tree holds descriptions, templates, and `REQ-*.md` files that agents (and humans) use to generate implementation later.

## How this fits together

```mermaid
flowchart LR
  README[README.md product vision]
  SD[solutiondesign.md technical design]
  COMP[components/ feature areas]
  REQ[REQ-*.md scoped work]
  CODE[Future src/ server/ code]

  README --> SD
  SD --> COMP
  COMP --> REQ
  REQ --> CODE
```

| Layer | Location | Role |
| --- | --- | --- |
| **Product** | [../README.md](../README.md) | What Murmuration is; features, ops, API catalogue |
| **Technical design** | [../solutiondesign.md](../solutiondesign.md) | Architecture, data model, conventions, agent workflow |
| **Components** | `./` (this folder) | Feature areas; each has a README + `requirements/` |
| **Requirements** | `*/requirements/REQ-*.md` | Testable slices — **source of truth for codegen** |
| **Templates** | `expectations/`, `testing/` | Requirement and test-scenario formats |

**Workflow:** Add or refine `REQ-*.md` → satisfy success criteria `[SC-n]` → generate code and tests → check criteria off.

When [README](../README.md) and a REQ conflict, **implement the REQ** for that slice and record the gap in the REQ or [solutiondesign §18](../solutiondesign.md#18-open-decisions).

---

## Component index

| Component | README | REQ ID range | Purpose |
| --- | --- | --- | --- |
| **Board** | [board/README.md](./board/README.md) | `REQ-11xxxx` | Kanban columns and board layout |
| **Card** | [card/README.md](./card/README.md) | `REQ-12xxxx` | Task fields, detail panel, per-card actions |
| **Scheduling** | [scheduling/README.md](./scheduling/README.md) | `REQ-13xxxx` | One-off & recurring schedules, occurrences, instances |
| **Configuration** | [configuration/README.md](./configuration/README.md) | `REQ-10xxxx` | Roles, agents, routing, settings |
| **Expectations** | [expectations/README.md](./expectations/README.md) | `REQ-RQxxxx` | UI to add/view/edit `REQ-*.md` (**portable**) |
| **Skill** | [skill/README.md](./skill/README.md) | — | OpenClaw agent skill + wake/notify hooks |
| **Docker** | [docker/README.md](./docker/README.md) | — | Container image, compose, host relay |
| **Testing** | [testing/README.md](./testing/README.md) | — | Test-scenario template (not a runtime feature) |

---

## REQ file conventions

- **One requirement per file** — filename matches metadata **ID** (e.g. `REQ-110001.md` → `REQ-110001`).
- **Format** — [expectations/template-requirements.md](./expectations/template-requirements.md).
- **Tests** — Scenarios from [testing/template-testscenario.md](./testing/template-testscenario.md); name tests `REQ-110001_SC-1_…`.
- **Status** — Draft until all `[SC-n]` items are implemented and verified.

### ID numbering

| Prefix | Component |
| --- | --- |
| `REQ-10xxxx` | Configuration |
| `REQ-11xxxx` | Board |
| `REQ-12xxxx` | Card |
| `REQ-13xxxx` | Scheduling |
| `REQ-RQxxxx` | Expectations (meta) |

Reserve the next free number in each range when adding a file.

---

## Expectations (reusable)

The **expectations** component is intentionally **project-agnostic**: same UI and file format can drive requirements in other repos. Murmuration-specific roots and ID rules live in [expectations/murmuration.manifest.json](./expectations/murmuration.manifest.json).

See [expectations/PORTABLE.md](./expectations/PORTABLE.md) for reuse in another project.

---

## Adding a new component

1. Create `components/{name}/README.md` (use board README as pattern).
2. Create `components/{name}/requirements/`.
3. Assign a new `REQ-{prefix}xxxx` range in this file and solutiondesign.
4. Register the path in `expectations/murmuration.manifest.json` if the Expectations UI should manage it.

---

## Current coverage

| Area | REQs | Notes |
| --- | --- | --- |
| Board | `REQ-110001`–`REQ-110005` | Columns, tiles, create, move, TV layout |
| Card | `REQ-120001`–`REQ-120007` | Panel, edit, resource, run, approve, terminal, events |
| Scheduling | `REQ-130001`–`REQ-130004` | Define schedules, materialize occurrences, 1-year view, instance linkage |
| Configuration | `REQ-100001`–`REQ-100007` | Settings API, roles, agents, resources, tabbed UI |
| Expectations | `REQ-RQ0001`–`REQ-RQ0008` | Requirements editor + success criteria |
| Skill | — | OpenClaw skill; canonical copy in `Skills/murmuration/` |
| Docker | — | Compose, Dockerfile, host relay |

Suggested implementation order: **configuration** (100006 first) → **board** (110001–110004) → **card** (120001–120006) → board 110005 / card 120007 as needed.
