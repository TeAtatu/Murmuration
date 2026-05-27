# Requirement: Filter and search requirements index

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0006` |
| **Priority** | `Should` |
| **Owner** | Scott |
| **Last updated** | 2026-05-24 |

## Story

| **WHEN:** | the project has many requirement files |
| **I WANT:** | to filter and search the requirements index |
| **SO THAT:** | I can quickly find requirements by component, ID, priority, or text |

## Description

Extends the index from REQ-RQ0001 with:

- **Filter by component** — one or more manifest component labels
- **Filter by priority** — Must / Should / Could (from metadata)
- **Search** — case-insensitive match across ID, title, description, and success criteria text

Filters and search combine (AND). Clearing filters restores the full list.

## Background

- Depends on REQ-RQ0001 parsed index data (no re-scan per keystroke if index is cached; re-scan acceptable for v1)

## Process flows

```mermaid
flowchart LR
  A[Full index] --> B[Apply component filter]
  B --> C[Apply priority filter]
  C --> D[Apply search text]
  D --> E[Filtered list]
```

## Success criteria

- [ ] [SC-1] When the user selects a single component filter, only requirements from that manifest component path are shown.
- [ ] [SC-2] When the user enters search text, only requirements whose ID, title, or body contain that text (case-insensitive) are shown.
- [ ] [SC-3] When the user clears all filters and search, the full index from REQ-RQ0001 is shown again.
- [ ] [SC-4] When no requirements match, the UI shows an empty state message (not an error).

## Test scenarios

### TS-1: Component filter

| | |
| --- | --- |
| **Covers** | SC-1 |
| **Type** | `manual` |
| **Preconditions** | Index lists Board and Configuration REQs |

**Steps**

1. Filter to Board only.

**Expected result**

- Only `REQ-11xxxx` files visible.

### TS-2: Search by ID fragment

| | |
| --- | --- |
| **Covers** | SC-2 |
| **Type** | `manual` |
| **Preconditions** | `REQ-RQ0001` exists |

**Steps**

1. Search `RQ0001`.

**Expected result**

- `REQ-RQ0001` appears; unrelated REQs hidden.

## Dependencies

- **REQ-RQ0001** — requirements index

## Open questions

- [ ] Add owner filter in v1 or defer?
