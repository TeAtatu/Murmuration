# Requirement: Requirement detail and success criteria

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0008` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-26 |

## Story

| **WHEN:** | using Expectations to review or update a requirement |
| **I WANT:** | all requirement detail sections—including success criteria—in a consistent read/edit UI |
| **SO THAT:** | I can maintain definitions of done without hand-editing Markdown |

## Description

This requirement owns **requirement detail content**: every template section shown in the detail panel, plus parse, serialize, validate, and edit logic—**especially success criteria**.

Other REQs delegate here:

| REQ | Role |
| --- | --- |
| [REQ-RQ0002](./REQ-RQ0002.md) | Open detail from index; view vs edit mode switch |
| [REQ-RQ0004](./REQ-RQ0004.md) | Save / Cancel workflow for the whole requirement |
| [REQ-RQ0005](./REQ-RQ0005.md) | General validation; calls success-criteria rules defined here |

### Detail sections (view and edit)

| Section | View | Edit |
| --- | --- | --- |
| Metadata | ID, Priority, Owner, Last updated, Component | Priority, Owner (ID fixed to filename in v1) |
| Story | WHEN / I WANT / SO THAT table | Three text fields |
| Description | Prose block | Textarea |
| Background | Prose block (if non-empty in view) | Textarea |
| Process flows | Mermaid source block (if non-empty in view) | Textarea |
| **Success criteria** | Intro + read-only checklist | Intro, add/edit/remove/toggle checklist |

All edit fields use the shared **`form-grid`** / **`field-label`** layout so styling matches across sections (SC-7).

### Success criteria — on-disk format

Each criterion is one Markdown checklist line:

```markdown
- [ ] [SC-1] When the user saves, the file on disk contains the new criterion text.
- [x] [SC-2] When checked in the UI, the file stores `[x]` in the checkbox.
```

Optional introductory prose may appear above the list. **Parser and serializer** for this section live in `server/successCriteria.ts` (single source of truth).

### Success criteria — edit behaviour

| Action | Behaviour |
| --- | --- |
| **Edit text** | Change outcome text for any `[SC-n]` line. |
| **Toggle done** | Check/uncheck; maps to `[ ]` / `[x]` on save. |
| **Add criterion** | Append with `n = max(existing) + 1` (or `1` if empty). Placeholder text until user edits. |
| **Remove criterion** | Delete row; **blocked** if only one remains. |
| **Edit intro** | Optional textarea; template default used on save if empty. |

Renumbering after delete is **not** required in v1 (gaps in `SC-n` allowed).

### Success criteria — validation (invoked by REQ-RQ0005)

| Rule | On save | On index |
| --- | --- | --- |
| At least one `[SC-n]` item | Error | Warning |
| `[SC-1]` must exist | Error | Warning |
| Each criterion has non-empty text | Error | — |

### Implementation map

| Layer | Module |
| --- | --- |
| Server parse/serialize/validate | `server/successCriteria.ts` |
| Server requirement parse | `server/parser.ts` (delegates SC block) |
| Server requirement serialize | `server/serializer.ts` (delegates SC block) |
| UI view | `src/requirementDetail/RequirementDetailView.tsx`, `SuccessCriteriaView.tsx` |
| UI edit | `src/requirementDetail/RequirementDetailEdit.tsx`, `SuccessCriteriaEditor.tsx` |
| UI helpers | `src/successCriteria.ts` (mirrors server numbering helpers) |

## Background

- Template: [template-requirements.md](../template-requirements.md)
- Search (REQ-RQ0006) indexes success criteria text after save

## Process flows

```mermaid
flowchart TD
  A[Index select] --> B[Load + parse REQ file]
  B --> C[RequirementDetailView]
  C --> D[Edit]
  D --> E[RequirementDetailEdit]
  E --> F{Section change}
  F -->|SC add/remove/edit| G[SuccessCriteriaEditor]
  F -->|Other fields| H[Draft state]
  G --> I[Save]
  H --> I
  I --> J[validateSuccessCriteria + REQ-RQ0005]
  J -->|ok| K[serialize + write disk]
  K --> C
```

## Functional requirements

1. Detail view must render all non-empty template sections from the parsed file.
2. Detail edit must expose every field in the table above with consistent `field-label` styling.
3. Success criteria view must be read-only; edit only in Edit mode.
4. `SuccessCriteriaEditor` must support add, remove, text edit, and checkbox toggle.
5. Server must parse and serialize success criteria only through `server/successCriteria.ts`.
6. Server validation for success criteria must run through `validateSuccessCriteria()`.

## Success criteria

- [ ] [SC-1] When the user adds a new criterion in Edit mode and saves, the `REQ-*.md` file contains a new `- [ ] [SC-n]` line with the next sequential number and the entered text.
- [ ] [SC-2] When the user edits an existing criterion text and saves, that `[SC-n]` line in the file shows the updated text and unchanged `n`.
- [ ] [SC-3] When the user toggles a criterion checkbox and saves, the file uses `[x]` for checked and `[ ]` for unchecked for that line.
- [ ] [SC-4] When the user removes a criterion (not the last one) and saves, that line no longer appears in the file and remaining criteria are unchanged except for the removal.
- [ ] [SC-5] When the user attempts to remove the only remaining criterion, the UI blocks the action or save fails with a clear validation message.
- [ ] [SC-6] When the user cancels Edit after changing success criteria, the on-disk file and view mode show the original criteria unchanged.
- [ ] [SC-7] Success criteria fields use the same form layout and styling as Story, Description, and other editable sections (`form-grid`, `field-label`).

## Test scenarios

### TS-1: Add criterion

| | |
| --- | --- |
| **Covers** | SC-1 |
| **Type** | `integration` |
| **Preconditions** | Requirement open in Edit with at least `[SC-1]` |

**Steps**

1. Click **Add criterion**; enter text; Save.

**Expected result**

- File contains new `- [ ] [SC-n]` line; view lists it unchecked.

### TS-2: Edit and toggle criterion

| | |
| --- | --- |
| **Covers** | SC-2, SC-3 |
| **Type** | `integration` |
| **Preconditions** | `[SC-1]` exists |

**Steps**

1. Change `[SC-1]` text; check checkbox; Save.

**Expected result**

- File: `- [x] [SC-1] <new text>`.

### TS-3: Remove criterion

| | |
| --- | --- |
| **Covers** | SC-4 |
| **Type** | `integration` |
| **Preconditions** | At least two criteria |

**Steps**

1. Remove `[SC-2]`; Save.

**Expected result**

- No `[SC-2]` in file; others intact.

### TS-4: Block removing last criterion

| | |
| --- | --- |
| **Covers** | SC-5 |
| **Type** | `manual` |
| **Preconditions** | Single criterion in draft |

**Steps**

1. Attempt Remove on only row.

**Expected result**

- Blocked with message; or save rejected.

### TS-5: Cancel discards success criteria edits

| | |
| --- | --- |
| **Covers** | SC-6 |
| **Type** | `manual` |

**Steps**

1. Edit mode: change SC; Cancel; reopen view.

**Expected result**

- Original criteria unchanged.

### TS-6: Consistent field styling

| | |
| --- | --- |
| **Covers** | SC-7 |
| **Type** | `manual` |

**Steps**

1. Open Edit on any requirement.

**Expected result**

- Success criteria intro and row inputs align with Description/Story field styling.

## Dependencies

- **REQ-RQ0002** — detail panel shell and view mode
- **REQ-RQ0004** — save/cancel persistence
- **REQ-RQ0005** — invokes `validateSuccessCriteria`
- **REQ-RQ0007** — error logging on save/parse failures

## Open questions

- [ ] Renumber `[SC-n]` after delete (v2)?
- [ ] Drag-and-drop reorder of criteria (v2)?
