# Requirement: Load manifest and list requirements

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0001` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-24 |

## Story

| **WHEN:** | working on or reviewing Murmuration requirements |
| **I WANT:** | to see all `REQ-*.md` files grouped by component |
| **SO THAT:** | I can find and open the right requirement without searching the repo manually |

## Description

On startup, Expectations loads the project **manifest** (Murmuration: `murmuration.manifest.json`) and scans each registered `components[].path` for `REQ-*.md` files. The UI shows a **requirements index**: component label, requirement ID, title (from the `# Requirement:` heading or metadata), priority, owner, and last updated.

Implementation must read paths from the manifest only — no hard-coded Murmuration directories in reusable code.

## Background

- Manifest schema: [PORTABLE.md](../PORTABLE.md), [murmuration.manifest.json](../murmuration.manifest.json)
- This is the entry point for all other Expectations features (view, create, edit)

## Process flows

```mermaid
flowchart TD
  A[App start] --> B[Load manifest]
  B --> C{Valid manifest?}
  C -->|no| D[Show error with path hint]
  C -->|yes| E[For each component path]
  E --> F[Scan REQ-*.md]
  F --> G[Parse metadata table]
  G --> H[Render requirements index]
```

## Success criteria

- [ ] [SC-1] When the app starts with a valid manifest, the requirements index lists every `REQ-*.md` file under each manifest `components[].path`.
- [ ] [SC-2] When the index is shown, each row displays at minimum: component label, requirement ID, priority, and owner from the file metadata table.
- [ ] [SC-3] When the manifest file is missing or invalid JSON, the UI shows a clear error and does not crash.
- [ ] [SC-4] When a requirement file exists but metadata **ID** does not match the filename, the row shows a validation warning indicator.

## Test scenarios

### TS-1: Index lists all manifest paths

| | |
| --- | --- |
| **Covers** | SC-1, SC-2 |
| **Type** | `integration` |
| **Preconditions** | Valid `murmuration.manifest.json`; at least one `REQ-*.md` per registered component path |

**Steps**

1. Start Expectations with manifest path set to repo root manifest.
2. Open the requirements index view.

**Expected result**

- All known REQ files appear, grouped or labelled by component (Board, Card, Configuration, Expectations).

### TS-2: Invalid manifest

| | |
| --- | --- |
| **Covers** | SC-3 |
| **Type** | `manual` |
| **Preconditions** | Manifest path points to missing or malformed file |

**Steps**

1. Start Expectations with invalid manifest.

**Expected result**

- User-visible error message; empty or disabled index; no unhandled exception.

## Dependencies

- **REQ-RQ0005** — validation warning for ID/filename mismatch (SC-4)

## Open questions

- [ ] Manifest discovery: env var `EXPECTATIONS_MANIFEST` vs fixed filename in repo root?
