# Murmuration — Solution Design

Technical foundation for implementing and extending Murmuration. Agents and contributors should treat this document as the **authoritative implementation reference** alongside requirement files under `components/*/requirements/`.

| Document | Role |
| --- | --- |
| [README.md](./README.md) | Product vision, user-facing features, ops, and API catalogue |
| **solutiondesign.md** (this file) | Architecture, data model, integration contracts, conventions |
| [components/README.md](./components/README.md) | Component index, REQ ID ranges, requirements-driven workflow |
| `components/*/requirements/REQ-*.md` | Scoped, testable work units (source of truth per feature slice) |
| `components/expectations/template-requirements.md` | Requirement file format |
| `components/testing/template-testscenario.md` | Test scenario format |
| `components/expectations/` | Portable requirements editor (see [PORTABLE.md](./components/expectations/PORTABLE.md)) |

When README and a requirement file conflict, **implement the requirement file** for that slice and record the discrepancy in the requirement’s **Open questions** or raise it before merging.

---

## 1. System purpose

Murmuration is a **self-hosted Kanban orchestration dashboard** for [OpenClaw](https://github.com/topics/openclaw) agents. Humans create and monitor tasks; OpenClaw agents execute them on the host; humans approve or reject before work is marked complete.

**Core constraints**

- Runs **only in Docker** for the main app (no host Node.js for the dashboard).
- OpenClaw runs on the **host**, reached via a **relay** process.
- **SQLite** for cards and events; **settings** for routing configuration.
- **Outbound-only** Slack notifications (no inbound Slack commands).
- **Resource safety gate**: no agent run without a resolved `resource` (path, repo root, or URL).

---

## 2. High-level architecture

```mermaid
flowchart TB
  subgraph browser [Browser / Display]
    UI[React SPA]
  end

  subgraph container [Docker: murmuration]
    API[Express API]
    DB[(SQLite)]
    Logs[Log files]
    API --> DB
    API --> Logs
  end

  subgraph host [Host machine]
    Relay[relay.js :8788]
    OC[OpenClaw CLI]
    Relay --> OC
  end

  subgraph external [External]
    Slack[Slack Webhook]
    GW[OpenClaw Gateway]
  end

  UI <-->|REST + SSE/poll| API
  API <-->|HTTP| Relay
  API -->|POST webhook| Slack
  API <-->|wake events| GW
```

### Component responsibilities

| Component | Location | Responsibility |
| --- | --- | --- |
| **React SPA** | `src/` | Kanban board, card detail, settings, terminal viewer, approval UI |
| **Express API** | `server/` | REST API, workflow transitions, persistence, notifications |
| **SQLite** | Docker volume `/data` | Cards, events, indexes |
| **Agent logs** | `LOGS_DIR` | Persisted stdout/stderr per card run |
| **relay.js** | `relay/` (host) | Spawn OpenClaw in correct cwd; stream output to API |
| **settings** | DB and/or `settings.json` | Roles, task types, model types, auto-assign, auto-approve rules |

---

## 3. Technology stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite | Dark theme via CSS variables; LAN/TV-friendly layout |
| Backend | Node.js 22, Express 5, TypeScript | Compiled to `dist/`; entry `server/index.js` |
| Database | SQLite via `node:sqlite` | File path `DB_PATH` (default `/data/murmuration.sqlite`) |
| Agent execution | OpenClaw on host | Invoked only through relay |
| Notifications | Slack Incoming Webhooks | Optional; triggered on workflow transitions |
| Packaging | Docker + Compose v2 | pnpm in build stage; Alpine runtime |
| Package manager | pnpm | `pnpm-lock.yaml`; frozen lockfile in CI/Docker |

---

## 4. Repository layout

Target structure (create missing paths as requirements are implemented):

```
murmuration/
├── server/
│   ├── index.ts              # HTTP server bootstrap
│   ├── routes/               # cards, settings, health, wake
│   ├── services/             # workflow, agent, slack, openclaw
│   ├── db/                   # schema, migrations, queries
│   └── types/                # shared server types
├── src/
│   ├── App.tsx               # Shell: board + settings modal
│   ├── App.css               # Theme tokens
│   ├── api.ts                # API client + DTO types
│   └── components/
│       ├── Board.tsx
│       ├── Card.tsx
│       ├── CardDetail.tsx
│       ├── TerminalViewer.tsx
│       ├── RoleSettings.tsx
│       └── ApprovalPanel.tsx
├── relay/
│   └── relay.js              # Host-side OpenClaw launcher
├── tests/                    # API + workflow tests
├── components/               # REQ-* specs + templates (see components/README.md)
│   ├── board/ card/ scheduling/ configuration/ expectations/ testing/
├── templates/
│   └── AGENTS-murmuration.md
├── docs/                     # docker-agent-access, slack, display
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── solutiondesign.md         # this file
└── README.md
```

**Agent rule:** Do not add dependencies or top-level folders without a requirement or explicit instruction. Match existing ESLint/TypeScript style when present.

---

## 5. Domain model

### 5.1 Card status workflow

Product target (from README) — **seven logical columns**, six active workflow states plus terminal outcomes:

| Status | Column purpose | Typical entry |
| --- | --- | --- |
| `Planned` | Queued; not yet started | Create card |
| `In Progress` | OpenClaw agent running | Start / run |
| `Propose` | Agent finished proposal; self-review | Agent completion hook |
| `Review` | Automated checks done; human notified | Review pass |
| `Approval` | Awaiting human sign-off | Move from Review |
| `Done` | Accepted | Approve (or auto-approve path) |
| `Stopped` | Cancelled or killed | Stop agent / manual |

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> InProgress: start
  InProgress --> Propose: agent_proposes
  Propose --> Review: review_pass
  Review --> Approval: needs_human
  Approval --> Done: approve
  Approval --> InProgress: reject_with_notes
  Propose --> Done: auto_approve
  InProgress --> Stopped: stop
  Planned --> Stopped: cancel
```

**Phased requirements:** Early REQ files (e.g. `requirements/board/`) may specify fewer columns (e.g. Backlog, Waiting, In progress, Review, Complete). Implement the REQ’s success criteria for that phase; extend the status enum and UI when merging toward the full workflow above.

**Implementation:** Represent status as a string enum in DB and TypeScript. All transitions go through a single **workflow service** that validates allowed edges, writes events, and triggers side effects (Slack, wake, relay).

### 5.2 Card entity

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string (UUID) | yes | Primary key |
| `title` | string | yes | Short label |
| `description` | string (markdown) | no | Task brief; may include `## Resource` fallback |
| `status` | CardStatus | yes | Workflow state |
| `role` | string | no | e.g. Developer, Trainer, Writer |
| `taskType` | string | no | e.g. Code Development, Training Run |
| `assignedAgent` | string | no | Resolved OpenClaw agent id/name |
| `modelType` | `Thinking` \| `Standard` | no | From settings routing |
| `resource` | string | no* | Path, repo root, or URL — *required before run |
| `approvalMode` | `manual` \| `auto` | yes | Derived from auto-approve rules |
| `tags` | string[] | no | Free-form labels |
| `startDate` | ISO date | no | |
| `dueDate` | ISO date | no | |
| `rejectionNotes` | string | no | Set on reject; fed back to agent on retry |
| `scheduleId` | string | no | Id of the schedule that generated this card; empty for one-off/manual cards |
| `scheduledFor` | ISO datetime | no | Occurrence time this instance represents (used to dedupe materialization) |
| `createdAt` | datetime | yes | |
| `updatedAt` | datetime | yes | |

### 5.3 Card event (audit trail)

Append-only log per card:

| Field | Type | Description |
| --- | --- | --- |
| `id` | string | Event id |
| `cardId` | string | FK |
| `type` | string | e.g. `status_change`, `agent_start`, `approve`, `reject` |
| `payload` | JSON | From/to status, actor, notes, etc. |
| `createdAt` | datetime | |

### 5.3a Schedule entity (one-off & recurring tasks)

A **schedule** is a reusable card template plus a recurrence rule. The scheduler
materializes Planned cards (instances) from it at each occurrence.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string (UUID) | yes | Primary key |
| `title` | string | yes | Instance card title |
| `description` / `role` / `taskType` / `resource` / `tags` | — | no | Copied onto each generated card |
| `recurrence` | `once` \| `recurring` | yes | One-off or repeating |
| `cron` | string | for recurring | 5-field cron (`min hour dom month dow`) |
| `timezone` | string (IANA) | no | Wall-clock timezone for cron (default `UTC`, DST-correct) |
| `startDate` | ISO datetime | once: yes | Single fire time (once) or earliest occurrence anchor (recurring) |
| `endDate` | ISO datetime | no | Upper bound; no occurrences after |
| `enabled` | boolean | yes | Paused schedules do not fire |
| `autoRun` | boolean | yes | If true, materialized cards auto-start the agent; else land in Planned |
| `lastRunAt` / `nextRunAt` | ISO datetime | no | Bookkeeping; `nextRunAt` recomputed on read |
| `createdAt` / `updatedAt` | datetime | yes | |

**Engine** (`server/cron.ts`): dependency-free cron parser + occurrence
generator. Supports `*`, lists, ranges, and steps; standard dom/dow OR
semantics; timezone-local evaluation via `Intl`. A `MAX_HORIZON_DAYS` (366)
safety cap bounds all look-ahead.

**Scheduler** (`server/scheduler.ts`): a tick loop (`SCHEDULER_TICK_MS`, default
30 s) materializes occurrences due since `lastRunAt`, capped to avoid floods
after downtime, and **deduped by `(scheduleId, scheduledFor)`** so a task never
double-fires. One-off schedules fire once even if their start is already in the
past at creation. The upcoming view computes occurrences on the fly (up to one
year) rather than materializing a year of cards.

### 5.4 Settings / routing configuration

Settings drive role → agent → model → auto-approve behaviour. Persist via `GET/PUT /api/settings` and mirror to **`settings.json`** on disk for portability and agent-readable config.

**`settings.json` shape (canonical):**

```json
{
  "version": 1,
  "roles": [
    {
      "id": "developer",
      "name": "Developer",
      "agent": "openclaw-dev",
      "taskTypes": [
        {
          "id": "code-development",
          "name": "Code Development",
          "modelType": "Thinking",
          "autoApprove": false
        }
      ]
    }
  ],
  "autoAssign": true,
  "defaults": {
    "modelType": "Standard"
  }
}
```

| Section | Purpose |
| --- | --- |
| `roles[]` | Named roles shown on cards and in settings UI |
| `roles[].agent` | OpenClaw agent identifier used when card is started |
| `roles[].taskTypes[]` | Task types per role with model and auto-approve |
| `autoAssign` | When true, map role/taskType to agent on start without manual pick |

**Load order:** SQLite settings row (if used) ↔ `settings.json` in data volume; API normalizes to one in-memory model. On `PUT /api/settings`, validate schema then persist to both DB and file.

---

## 6. Resource resolution

Before `POST /api/cards/:id/run`:

1. Use `card.resource` if set.
2. Else parse `description` for a markdown section `## Resource` and use its body (trimmed).
3. Else **block execution** with `400` and a clear error code (e.g. `RESOURCE_REQUIRED`).

Relay receives resolved path/URL and sets OpenClaw working directory accordingly. Optional `settings.storage.hostWorkspaceRoot` maps container workspace paths to the host when the relay runs OpenClaw outside the container. Only `/data` (persistence volume) is required for container replacement.

---

## 7. API design

Base URL: `http://<host>:8787`. JSON request/response. Errors: `{ "error": string, "code"?: string }`.

### 7.1 Principles

- **Idempotent reads**; writes return updated entity or `{ ok: true }`.
- **Workflow mutations** prefer dedicated endpoints (`/run`, `/approve`, `/reject`) over raw status PATCH when side effects apply.
- **List filters:** `GET /api/cards?status=Planned`.
- **Search:** `GET /api/cards/search?q=`.

### 7.2 Endpoint summary

| Area | Methods | Notes |
| --- | --- | --- |
| Cards CRUD | `GET/POST/PATCH/DELETE /api/cards` | PATCH must not bypass workflow rules for status |
| Bulk | `POST /api/cards/purge?status=` | |
| Agent | `POST .../run`, `.../stop`, `.../approve`, `.../reject` | Run checks resource + relay health |
| Terminal | `GET .../terminal?lines=200` | Tail log file or relay stream buffer |
| Events | `GET .../logs` | Card event history |
| Settings | `GET/PUT /api/settings` | Validates against settings schema |
| Schedules | `GET/POST /api/schedules`, `GET/PATCH/DELETE /api/schedules/:id` | One-off & recurring task templates |
| Occurrences | `GET /api/schedules/:id/occurrences`, `GET /api/occurrences` | Planned occurrences up to 1 year (per-schedule and global agenda) |
| Instances | `GET /api/schedules/:id/instances`, `POST /api/schedules/:id/run-now` | Cards generated by a schedule; force due materialization |
| System | `GET /api/health` | DB + relay reachability optional |
| Wake | `POST /api/wake` | OpenClaw gateway callbacks |

Full route catalogue: [README — API Reference](./README.md#api-reference).

### 7.3 Real-time terminal output

**v1 approach:** Polling `GET /api/cards/:id/terminal?lines=N` every 1–2s while status is `In Progress` (simple, works through Docker).

**Future:** SSE or WebSocket from API if relay streams incrementally to server.

---

## 8. OpenClaw integration

### 8.1 Host relay

| Item | Value |
| --- | --- |
| Process | `node relay/relay.js --port 8788` |
| Config | `AGENT_RELAY_URL=http://host.docker.internal:8788` |
| Contract | API `POST /run` with `{ cardId, resource, role, agent, prompt }` → relay spawns `openclaw` with host env |

Relay responsibilities:

- Validate OpenClaw on `PATH` (`openclaw --version`).
- Set cwd from `resource` when it is a directory path.
- Capture stdout/stderr to log files API can tail.
- Report exit code and completion to API (callback or polling endpoint).

### 8.2 Gateway wake

When `OPENCLAW_CONFIG` is set, notify gateway on:

- Card created (optional)
- Card `Done` or `Stopped`

`POST /api/wake` body example:

```json
{ "event": "card.done", "cardId": "abc123", "title": "Refactor auth module" }
```

### 8.3 Agent prompt assembly

Build prompt from: title, description, resource, role, task type, rejection notes (on retry), and optional `templates/AGENTS-murmuration.md` rules. Keep assembly in `server/services/agent.ts` for testability.

---

## 9. Notifications (Slack)

Outbound only. Fire on transitions to:

- `Review`, `Approval`
- Reject → `In Progress`
- `Done`, `Stopped`

Use `SLACK_WEBHOOK_URL` and `SLACK_NOTIFY_CHANNEL`. Message includes title, role, resource, deep link `http://<host>:8787/cards/:id`. Failures log but do not roll back workflow state.

---

## 10. Frontend architecture

| Concern | Approach |
| --- | --- |
| State | React state + context for board; refetch after mutations |
| API | Central `src/api.ts` with typed functions per endpoint |
| Board | One column component per status; drag-and-drop calls PATCH or workflow endpoint |
| Card detail | Side panel: all card fields, resource editor, approval actions |
| Terminal | `TerminalViewer` polls while in progress |
| Settings | Modal `RoleSettings` ↔ `GET/PUT /api/settings` |
| Theme | Dark, high contrast, responsive for wall displays |

**Routing:** Minimal — board at `/`, optional deep link `/cards/:id` for Slack links.

---

## 11. Backend architecture

Layering:

```
routes → services → db
         ↘ relay client, slack client, openclaw wake
```

| Service | Responsibility |
| --- | --- |
| `workflowService` | Valid status transitions, auto-approve shortcut, reject loop |
| `cardService` | CRUD, search, purge |
| `agentService` | Run/stop, resource check, relay calls |
| `settingsService` | Load/save/validate settings |
| `notificationService` | Slack formatting and POST |
| `eventService` | Append and query card events |
| `scheduler` | Cron engine (`cron.ts`) + tick loop materializing due schedule occurrences into Planned cards |
| `scheduleService` | Validate schedule payloads; compute upcoming occurrences (annotated with instance ids) |

**DB migrations:** Versioned SQL files or incremental `CREATE IF NOT EXISTS` on boot for v1; record `schema_version` in DB.

---

## 12. Docker and runtime

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | Session signing (future auth) |
| `HOST` / `PORT` | Bind `0.0.0.0:8787` default |
| `DB_PATH` | SQLite file |
| `LOGS_DIR` | Per-card agent logs |
| `OPENCLAW_CONFIG` | Gateway integration |
| `AGENT_RELAY_URL` | Relay base URL |
| `SLACK_*` | Webhook + channel |

See [README — Docker Setup](./README.md#docker-setup) for `docker-compose.yml` and `Dockerfile`.

**Health check:** `GET /api/health` returns `{ "status": "ok", "db": true, "relay": true|false }`.

---

## 13. Security model

- **Default:** No auth; intended for trusted LAN. Bind `127.0.0.1` if localhost-only.
- **Secrets:** `.env` only; never commit `SECRET_KEY` or Slack URL.
- **Relay:** Runs with host user privileges — document least-privilege in `docs/docker-agent-access.md`.
- **Input:** Sanitize card text for storage; validate `resource` does not escape intended roots when possible (relay-side path checks).

---

## 14. Testing strategy

| Level | Location | Focus |
| --- | --- | --- |
| Unit | `tests/unit/` | Workflow transitions, resource parser, settings validation |
| API | `tests/api/` | Supertest against Express app with in-memory or temp SQLite |
| Integration | `tests/integration/` | Relay mocked; Slack mocked |

**Requirement linkage:** Each `REQ-*` success criterion `[SC-n]` should map to one or more tests (see `components/testing/template-testscenario.md`). Test names: `REQ-110001_SC-1_board_shows_five_columns`.

**CI (when added):** `pnpm test`, `pnpm lint`, Docker build.

---

## 15. Agent-driven development workflow

1. **Pick work** — Open a `components/<area>/requirements/REQ-*.md` file (e.g. `board/`, `configuration/`).
2. **Read** — Story, description, success criteria, process flows (Mermaid).
3. **Plan** — Map criteria to server routes, DB columns, UI components using this solution design.
4. **Implement** — Smallest change that satisfies all `[SC-n]` items for that REQ.
5. **Test** — Add scenarios from `template-testscenario.md`; name tests with REQ + SC ids.
6. **Do not expand scope** — Out-of-scope items belong in a new REQ or README roadmap.

**Definition of done (per REQ)**

- All success criteria checked.
- API/types aligned with sections 5–7 above unless REQ explicitly documents a deviation.
- No secrets in repo; `.env.example` updated if new env vars.
- README updated only for user-visible behaviour changes.

---

## 16. Conventions

| Topic | Convention |
| --- | --- |
| Language | TypeScript strict mode for `src/` and `server/` |
| IDs | UUID v4 for cards and events |
| Status strings | Pascal case with space: `"In Progress"` (match README UI labels) |
| REQ IDs | `REQ-1xxxxx` — reference in commits: `feat(board): REQ-100001 five columns` |
| Dates | ISO 8601 UTC in API |
| Errors | HTTP status + `{ error, code }` |

---

## 17. Non-goals (current version)

- Inbound Slack or email task creation
- Multi-tenant / cloud SaaS deployment
- Running OpenClaw inside the container
- Public internet exposure without reverse proxy (document only)

Roadmap items (auth, dependencies, metrics): [README — Roadmap](./README.md#roadmap).

---

## 18. Open decisions

| Topic | Options | Notes |
| --- | --- | --- |
| Column set | README 7-column vs REQ 5-column | Implement REQ first; extend enum when merging phases |
| Settings storage | SQLite only vs SQLite + `settings.json` | Prefer dual-write per section 5.4 |
| Terminal transport | Poll vs SSE | Start with poll per section 7.3 |
| Auth | None vs token vs Passkey | Roadmap; reserve `SECRET_KEY` usage |

Update this table when decisions are made.

---

## 19. Related documents

- [README.md](./README.md) — features, quick start, troubleshooting
- [components/README.md](./components/README.md)
- [components/expectations/template-requirements.md](./components/expectations/template-requirements.md)
- [components/testing/template-testscenario.md](./components/testing/template-testscenario.md)
- [components/expectations/PORTABLE.md](./components/expectations/PORTABLE.md)
- `docs/docker-agent-access.md` (to be added with relay hardening)
- `docs/slack-notifications.md`
- `docs/display-setup.md`

---

*Last updated: 2026-05-24 — align with README v1.0.0 product definition.*
