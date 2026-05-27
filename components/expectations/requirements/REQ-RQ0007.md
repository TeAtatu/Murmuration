# Requirement: Error logging for troubleshooting

| Field | Value |
| --- | --- |
| **ID** | `REQ-RQ0007` |
| **Priority** | `Must` |
| **Owner** | Scott |
| **Last updated** | 2026-05-24 |

## Story

| **WHEN:** | using Expectations and something goes wrong |
| **I WANT:** | error details written to logs with enough context to diagnose the issue |
| **SO THAT:** | I can review and resolve failures without guessing what failed |

## Description

When an error or unexpected failure occurs in the **API** or **UI**, the system must record structured log entries. Logs are for operators and developers (terminal / browser devtools), separate from user-facing messages in the UI.

### What to log

| Category | Examples | Minimum log fields |
| --- | --- | --- |
| **API — request** | Unhandled exception, 5xx response | `timestamp`, `level`, `source` (`api`), `method`, `path`, `message`, `stack` (dev) |
| **API — manifest** | Missing file, invalid JSON | `timestamp`, `level`, `manifestPath`, `message` |
| **API — filesystem** | Read/write/delete failure | `timestamp`, `level`, `operation`, `filePath`, `message`, `errno` if present |
| **API — parse** | Single REQ file fails to parse | `timestamp`, `level`, `filePath`, `message` (index continues; file skipped with warning) |
| **UI — network** | API unreachable, non-JSON response | `timestamp`, `level`, `source` (`ui`), `url`, `message` |
| **UI — action** | Save/create/load failure after API error | `timestamp`, `level`, `action`, `componentId`, `filename`, `message` |

### What not to log

- Successful reads, saves, or list operations (no noise in v1).
- Full requirement file body or secrets from `.env`.

### Log levels

| Level | Use |
| --- | --- |
| `error` | Operation failed; user impact |
| `warn` | Recoverable issue (e.g. one bad REQ file skipped, validation warnings on index) |

### Output destinations (v1)

| Layer | Destination |
| --- | --- |
| **Server** | `stderr` via shared `server/logger.ts` (JSON lines or prefixed text) |
| **UI** | `console.error` / `console.warn` with prefix `[Expectations]` in development builds |

Optional later: log file under `components/expectations/logs/` (out of scope for v1 unless noted in open questions).

## Background

- Complements REQ-RQ0001 (manifest errors shown in UI **and** logged on server).
- User-facing copy stays short; logs carry technical detail (paths, status codes, stack traces in dev).
- Portable: logger module has no Murmuration-specific strings; context passed by callers.

## Process flows

```mermaid
flowchart TD
  A[Error occurs] --> B{Layer?}
  B -->|API| C[logger.error with route + context]
  B -->|UI| D[console.error with action + context]
  C --> E[Return safe JSON error to client]
  D --> F[Show user-friendly banner]
  C --> G[Operator reads terminal]
  D --> H[Developer reads browser console]
```

## Functional requirements

1. All API route handlers must catch unexpected errors and log before returning `{ "error": "..." }` with an appropriate HTTP status.
2. A central Express error middleware must log any unhandled errors not caught by routes.
3. Manifest load failures (REQ-RQ0001) must be logged when `loadManifest()` returns `ok: false`.
4. File read/write/delete failures must log `filePath` and the underlying error message.
5. When scanning requirements, a parse failure for one file must log a warning and exclude that file from the index without failing the whole list.
6. The UI `api` client must log network failures with the request path before throwing a user-facing error.
7. The UI must log action failures (open, save, create, delete) with `componentId` and `filename` when known.

## Success criteria

- [ ] [SC-1] When the API throws on `GET /api/requirements`, a log line is written to stderr containing the request path and error message.
- [ ] [SC-2] When the manifest file is missing, the server logs the manifest path and reason, and the UI still shows a clear error (REQ-RQ0001).
- [ ] [SC-3] When writing a requirement file fails (e.g. permission denied), the server logs `operation`, `filePath`, and the error message.
- [ ] [SC-4] When one `REQ-*.md` file fails to parse during scan, the server logs a warning with `filePath` and other requirements still appear in the index.
- [ ] [SC-5] When the UI cannot reach the API, the browser console shows a `[Expectations]` log entry including the API URL or path.
- [ ] [SC-6] When save fails after a validation or server error, the UI logs the action (`save`), `componentId`, `filename`, and error message.

## Test scenarios

### TS-1: API manifest missing

| | |
| --- | --- |
| **Covers** | SC-1, SC-2 |
| **Type** | `manual` |
| **Preconditions** | `EXPECTATIONS_MANIFEST` points to a non-existent file |

**Steps**

1. Start API with invalid manifest env.
2. Call `GET /api/manifest`.
3. Inspect terminal stderr.

**Expected result**

- Log entry references manifest path and “not found” (or equivalent).
- Response is 503 with JSON error body.

### TS-2: Unparseable requirement file

| | |
| --- | --- |
| **Covers** | SC-4 |
| **Type** | `manual` |
| **Preconditions** | One `REQ-*.md` in a manifest path is empty or corrupt |

**Steps**

1. Start app; load requirements index.

**Expected result**

- stderr warning names the file path.
- Other requirements still listed in UI.

### TS-3: API stopped — UI fetch

| | |
| --- | --- |
| **Covers** | SC-5 |
| **Type** | `manual` |
| **Preconditions** | UI running; API not running |

**Steps**

1. Open UI in browser; open devtools console.
2. Refresh page.

**Expected result**

- `[Expectations]` error in console mentioning API unreachable or fetch failure.
- UI shows operator-friendly message (not raw “Failed to fetch” only).

## Dependencies

- **REQ-RQ0001** — manifest error surfacing
- **REQ-RQ0004** — save failures
- Applies across all API routes and UI actions

## Open questions

- [ ] Persist logs to `components/expectations/logs/expectations.log` in v2?
- [ ] Include `X-Request-Id` header for correlating UI and API logs?
