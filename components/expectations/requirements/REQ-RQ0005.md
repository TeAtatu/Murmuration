# Requirement: Validate requirement structure

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0005` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-24 |

## Story

| **WHEN:** | creating or saving a requirement |
| **I WANT:** | the system to check structure and ID rules |
| **SO THAT:** | every `REQ-*.md` file is usable for implementation and codegen |

## Description

Expectations runs **validation** when loading the index (warnings), and **before save** (blocking errors) for create (REQ-RQ0003) and edit (REQ-RQ0004).

### Validation rules

| Rule | Severity on save | Severity on index |
| --- | --- | --- |
| Filename matches metadata **ID** (`REQ-110001.md` ↔ `REQ-110001`) | Error | Warning |
| Metadata table present with ID, Priority, Owner, Last updated | Error | Warning |
| Story table present with WHEN, I WANT, SO THAT | Error | — |
| `## Description` section exists | Error | — |
| Success criteria rules | See [REQ-RQ0008](./REQ-RQ0008.md) (`validateSuccessCriteria`) | |
| ID matches component `idPattern` from manifest (e.g. `REQ-11xxxx`) | Error | Warning |

Errors prevent save; warnings are visible but do not block save unless configured otherwise.

## Background

- Portable: rules apply to any project using the same template; `idPattern` per component comes from manifest only
- Does not validate Mermaid syntax in v1 (optional warning only)

## Process flows

```mermaid
flowchart TD
  A[Parse REQ markdown] --> B[Run rules]
  B --> C{Errors?}
  C -->|yes| D[Return error list]
  C -->|no| E{Warnings?}
  E -->|yes| F[Return warnings + allow save]
  E -->|no| G[OK]
```

## Success criteria

- [ ] [SC-1] When metadata ID differs from the filename, validation returns an error that names both values.
- [ ] [SC-2] When a required section is missing, validation returns an error identifying the missing section.
- [ ] [SC-3] When success criteria violate [REQ-RQ0008](./REQ-RQ0008.md) rules (e.g. missing `[SC-1]`), validation returns an error naming the rule.
- [ ] [SC-4] When the requirement ID does not match the component’s manifest `idPattern`, validation returns an error.
- [ ] [SC-5] When all rules pass, validation returns success with no blocking errors.

## Test scenarios

### TS-1: ID filename mismatch

| | |
| --- | --- |
| **Covers** | SC-1 |
| **Type** | `unit` |
| **Preconditions** | Parsed file `REQ-RQ0005.md` with metadata ID `REQ-RQ0099` |

**Steps**

1. Run validator.

**Expected result**

- Error: ID does not match filename.

### TS-2: Missing Story section

| | |
| --- | --- |
| **Covers** | SC-2 |
| **Type** | `unit` |
| **Preconditions** | File without Story table |

**Steps**

1. Run validator before save.

**Expected result**

- Error: Story section missing.

### TS-3: Valid file passes

| | |
| --- | --- |
| **Covers** | SC-5 |
| **Type** | `unit` |
| **Preconditions** | Fully formed REQ per template |

**Steps**

1. Run validator on `REQ-RQ0001.md` after this REQ is complete.

**Expected result**

- No blocking errors.

## Dependencies

- **REQ-RQ0001** — warn on index load
- Used by **REQ-RQ0003**, **REQ-RQ0004**
- Success criteria rules implemented in **REQ-RQ0008** / `server/successCriteria.ts`

## Open questions

- [ ] Should empty Description be an error or warning on save?
