# Requirement: Create requirement from template

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0003` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-24 |

## Story

| **WHEN:** | defining new work for a component |
| **I WANT:** | to create a new `REQ-*.md` from the canonical template |
| **SO THAT:** | the file has the correct structure and ID before I fill in details |

## Description

The user chooses **Add requirement**, selects a **component** from the manifest (e.g. Board, Card), and the system:

1. Determines the next available ID for that component’s `idPattern` (e.g. next `REQ-11xxxx` in `components/board/requirements/`).
2. Creates `REQ-{id}.md` in that component’s `path` using sections from `templatePath` in the manifest.
3. Pre-fills metadata: **ID**, **Last updated** (today), empty Story/Description, placeholder success criteria.
4. Opens the new file in **edit** mode (REQ-RQ0004).

Save is blocked until REQ-RQ0005 validation passes (at minimum: ID matches filename, required sections present).

## Background

- ID allocation: scan existing files in target directory; increment numeric suffix per pattern
- Template source: `manifest.templatePath`

## Process flows

```mermaid
flowchart TD
  A[Add requirement] --> B[Select component]
  B --> C[Compute next REQ ID]
  C --> D[Create file from template]
  D --> E{Validation}
  E -->|pass| F[Open in editor]
  E -->|fail| G[Show errors]
```

## Success criteria

- [ ] [SC-1] When the user completes Add and selects a component, a new `REQ-*.md` file is created in that component’s manifest `path`.
- [ ] [SC-2] When the file is created, the metadata **ID** field equals the filename without `.md` (e.g. `REQ-110002.md` → `REQ-110002`).
- [ ] [SC-3] When the file is created, it contains all required sections from the template (metadata, Story, Description, Background, Process flows, Success criteria).
- [ ] [SC-4] When the user cancels before save, no file is left on disk (or empty draft is removed).

## Test scenarios

### TS-1: Create board requirement

| | |
| --- | --- |
| **Covers** | SC-1, SC-2, SC-3 |
| **Type** | `integration` |
| **Preconditions** | `REQ-110001.md` exists; manifest lists board path |

**Steps**

1. Add requirement → Board.
2. Confirm create.

**Expected result**

- New `REQ-110002.md` (or next free id) on disk under `components/board/requirements/`.
- File opens in editor; ID in header matches filename.

### TS-2: Cancel create

| | |
| --- | --- |
| **Covers** | SC-4 |
| **Type** | `manual` |
| **Preconditions** | Add flow started |

**Steps**

1. Start Add; cancel before save.

**Expected result**

- No orphan file, or draft deleted.

## Dependencies

- **REQ-RQ0001** — manifest component list and paths
- **REQ-RQ0004** — editor after create
- **REQ-RQ0005** — validation on first save

## Open questions

- [ ] Allow manual ID override for advanced users, or always auto-assign?
