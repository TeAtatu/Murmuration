# Requirement: View requirement detail

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0002` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-26 |

## Story

| **WHEN:** | reviewing a requirement |
| **I WANT:** | to open it and read all sections in a clear layout |
| **SO THAT:** | I understand scope and success criteria before implementation or codegen |

## Description

From the requirements index, the user selects a requirement and opens a **read-only detail view**.

**Section content and layout** are defined and implemented in [REQ-RQ0008](./REQ-RQ0008.md) (`RequirementDetailView`). This requirement covers:

- Loading the selected `REQ-*.md` file from the manifest path
- Showing the detail panel in **view** mode (non-editable)
- Providing an **Edit** control that switches to edit mode ([REQ-RQ0004](./REQ-RQ0004.md))

## Background

- Depends on REQ-RQ0001 index to resolve file path
- Mermaid render optional for v1 (raw code block acceptable)

## Process flows

```mermaid
flowchart LR
  A[Index row click] --> B[Load REQ file]
  B --> C[REQ-RQ0008 detail view]
  C --> D[Edit button]
```

## Success criteria

- [ ] [SC-1] When the user selects a requirement from the index, the detail view shows every non-empty section from that file (per REQ-RQ0008).
- [ ] [SC-2] When the file contains a Story table, it is displayed with WHEN, I WANT, and SO THAT rows.
- [ ] [SC-3] When the file contains success criteria, they are shown read-only per REQ-RQ0008.
- [ ] [SC-4] When the user is in view mode, fields are not editable until Edit is activated.

## Test scenarios

### TS-1: Open existing requirement

| | |
| --- | --- |
| **Covers** | SC-1, SC-2, SC-3 |
| **Type** | `integration` |
| **Preconditions** | `REQ-110001.md` exists with filled Story and success criteria |

**Steps**

1. Open index; click `REQ-110001`.

**Expected result**

- Detail shows metadata, story, description, and success criteria matching the file.

### TS-2: View mode not editable

| | |
| --- | --- |
| **Covers** | SC-4 |
| **Type** | `manual` |

**Steps**

1. Attempt to change fields without clicking Edit.

**Expected result**

- No changes persisted; read-only display.

## Dependencies

- **REQ-RQ0001** — index and file path
- **REQ-RQ0008** — detail section rendering

## Open questions

- [ ] Rendered Markdown preview vs structured panels only?
