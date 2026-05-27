# Requirement: Edit and save requirement

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0004` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-26 |

## Story

| **WHEN:** | updating a requirement |
| **I WANT:** | to edit sections in a form and save back to the `REQ-*.md` file |
| **SO THAT:** | the repo stays the source of truth for agents and codegen |

## Description

From view mode ([REQ-RQ0002](./REQ-RQ0002.md)), the user clicks **Edit** and changes fields in the detail form.

**Which fields exist and how they are edited** is owned by [REQ-RQ0008](./REQ-RQ0008.md) (`RequirementDetailEdit`, including success criteria via `SuccessCriteriaEditor`).

This requirement owns the **persistence workflow** only:

| Action | Behaviour |
| --- | --- |
| **Save** | Validate ([REQ-RQ0005](./REQ-RQ0005.md)); serialize full requirement to Markdown; write original file path; refresh view; set **Last updated** to today |
| **Cancel** | Discard draft; return to view mode; on-disk file unchanged (delete new unsaved file if applicable) |

Renaming metadata ID does **not** rename the file in v1 (validation error if ID ≠ filename).

## Background

- Filesystem write for Murmuration v1 ([PORTABLE.md](../PORTABLE.md))
- **Last updated** set to `YYYY-MM-DD` on successful save

## Process flows

```mermaid
flowchart TD
  A[View mode] --> B[Edit]
  B --> C[REQ-RQ0008 edit form]
  C --> D[Save]
  D --> E{REQ-RQ0005 valid?}
  E -->|yes| F[Write Markdown]
  F --> G[View refreshed]
  E -->|no| H[Show errors]
  C --> I[Cancel]
  I --> A
```

## Success criteria

- [ ] [SC-1] When the user saves valid edits, the on-disk `REQ-*.md` file reflects all changed sections (including success criteria per REQ-RQ0008).
- [ ] [SC-2] When save succeeds, **Last updated** is set to the save date.
- [ ] [SC-3] When the user clicks Cancel, unsaved changes are discarded and the file on disk is unchanged.
- [ ] [SC-4] When save fails validation, no partial write occurs and the user sees which rules failed.

## Test scenarios

### TS-1: Save description change

| | |
| --- | --- |
| **Covers** | SC-1, SC-2 |
| **Type** | `integration` |

**Steps**

1. Edit Description; Save.

**Expected result**

- File updated; Last updated is today.

### TS-2: Cancel discards edits

| | |
| --- | --- |
| **Covers** | SC-3 |
| **Type** | `manual` |

**Steps**

1. Edit Description; Cancel; verify file externally.

**Expected result**

- Original content unchanged.

### TS-3: Invalid save blocked

| | |
| --- | --- |
| **Covers** | SC-4 |
| **Type** | `integration` |

**Steps**

1. Set metadata ID ≠ filename; Save.

**Expected result**

- Save rejected; file unchanged.

## Dependencies

- **REQ-RQ0002** — view mode and load
- **REQ-RQ0005** — validation
- **REQ-RQ0008** — editable fields and success criteria

## Open questions

- [ ] Auto-save draft vs explicit Save only?
