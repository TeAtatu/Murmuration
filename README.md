# Murmuration 🐦

**OpenClaw Agent Orchestration Kanban Board — Self-Hosted, Docker-Native**

Assign tasks to your OpenClaw agents, monitor them in real-time, and keep a human in the loop — all from a single network-accessible dashboard built for always-on display.

[![Version](https://img.shields.io/badge/version-1.0.0-blue)]()
[![Docker](https://img.shields.io/badge/docker-required-blue)]()
[![OpenClaw](https://img.shields.io/badge/OpenClaw-native-brightgreen)]()
[![License](https://img.shields.io/badge/license-MIT-orange)]()

> Named after the emergent coordinated behaviour of starling flocks — many agents moving as one.

[Quick Start](#quick-start) · [Features](#features) · [How It Works](#how-it-works) · [Configuration](#configuration) · [Docker Setup](#docker-setup) · [API Reference](#api-reference) · [Display on a Screen](#display-on-a-screen)

---

## Why Murmuration?

OpenClaw gives you powerful AI agents. Murmuration gives you control over them.

Without a dedicated board, managing multiple OpenClaw agents means juggling terminal sessions, losing track of what's in progress, and missing the moment a task needs your eyes. Murmuration solves this with a purpose-built Kanban board where:

- **The board is your command centre** — create, assign, and monitor tasks without touching a terminal
- **Agents are assigned by role** — Developer, Trainer, Writer, mapped to the right OpenClaw agent automatically
- **Nothing deploys without you** — every task passes through a human Review and Approval stage before it's marked Done
- **You're notified when you're needed** — Slack notifications fire when a card reaches Review, so you're never blocking your agents
- **Everything runs in Docker** — one command starts the full stack; no host dependencies beyond Docker itself

---

## Features

### Core Kanban Board

- **7-Column Workflow** — Planned → In Progress → Propose → Review → Action → Done / Stopped
- **Card Detail Panel** — title, description, task type, assigned agent, role, model type, resource, approval mode, start date, due date, tags, timestamps
- **Drag-and-drop** column transitions (or API-driven status changes)
- **Bulk operations** — purge by status, archive completed cards, export to Markdown

### Scheduling — One-off & Recurring Tasks

- **One-off or recurring** — every task can run once at a chosen time, or repeat on a defined schedule
- **Cron-style recurrence with friendly presets** — Hourly / Daily / Weekly / Monthly builders, or a raw 5-field cron expression for full control
- **Timezone-aware** — schedules fire against an IANA timezone (e.g. `Pacific/Auckland`), DST-correct
- **See the schedule and every instance** — each generated card links back to its schedule; the schedule view lists all materialized instances and their status
- **One-year forward view** — the schedule detail shows every planned occurrence up to 12 months ahead, grouped by month; a global agenda merges occurrences across all schedules
- **Auto-run or queue** — a schedule can auto-start its agent on each occurrence, or simply drop a card into **Planned** for an agent/human to pick up
- **Resilient** — missed occurrences (e.g. after downtime) are caught up on the next tick, deduplicated so a task never double-fires

### OpenClaw Agent Orchestration

- **OpenClaw-native** — Murmuration is built specifically for the OpenClaw AI harness; no other execution backends
- **Role-based auto-assignment** — map roles (Developer, Trainer, Writer) and task types (code development, training runs, content creation) to the appropriate OpenClaw agent
- **Resource safety gate** — agent execution is blocked until a valid `resource` is set on the card (a file path, repository, or URL), preventing agents from running blind
- **Auto-approve mode** — cards can be flagged to skip manual approval for low-risk, repeatable tasks
- **Automatic review cycle** — after an agent proposes changes, a review pass is triggered before the card reaches the human Approval column

### Human-in-the-Loop

- **Approval workflow** — every non-auto-approved card must pass through human review before marking Done
- **Rejection loop** — rejected cards revert to In Progress automatically; the agent retries with the reviewer's feedback attached
- **Audit trail** — timestamped event log on every card captures every status change, agent action, and human decision

### Real-time Monitoring

- **Live terminal viewer** — stream OpenClaw agent stdout/stderr directly in the browser as the task runs
- **Card event log** — full history of every state transition and action on a card

### Notifications (Outbound Only)

- **Slack notifications** — a message is posted to your configured Slack channel when a card reaches the Review or Approval column, prompting human action. No inbound task creation via Slack.
- **OpenClaw Gateway** — wake notifications sent to the OpenClaw gateway on card creation and on Done/Stopped status

### Infrastructure

- **Docker-native** — designed to run exclusively in Docker; no manual Node.js setup required on the host
- **SQLite storage** — zero-config, file-based database, persisted via a named Docker volume
- **LAN-accessible by default** — binds to `0.0.0.0` inside the container; access from any device on your network
- **Always-on display ready** — responsive dark UI optimised for wall-mounted screens and TV display
- **React 19, TypeScript** — modern, maintainable frontend

---

## Screenshots

> _(Add screenshots here once the UI is built)_

| File | Description |
|---|---|
| `dashboard.png` | 7-column board with a card in the Approval column |
| `card_detail.png` | Card detail panel — resource, role, model type, approval mode |
| `terminal_viewer.png` | Live OpenClaw agent output streamed in the browser |
| `review_notification.png` | Slack notification prompting human review |

---

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/TeAtatu/murmuration.git
cd murmuration

# 2. Copy and edit environment config
cp components/docker/.env.example components/docker/.env
# Edit components/docker/.env — set SECRET_KEY (and optional Slack / gateway vars)

# 3. Build and start the stack (local image — not on Docker Hub)
docker compose up -d --build

# 4. Open the dashboard
open http://localhost:8787
```

The dashboard is immediately accessible from any device on your network at `http://<host-ip>:8787`.

---

## Prerequisites

- **Docker Engine 24+** and **Docker Compose v2** — nothing else required on the host
- **OpenClaw** installed and authenticated on the host machine
- A **Slack incoming webhook URL** (optional, for review notifications)

### OpenClaw on the Host

Murmuration spawns OpenClaw as a process on the host machine via a lightweight relay. The relay inherits your host environment — your OpenClaw config, credentials, and workspace paths all carry over automatically.

```bash
# Verify OpenClaw is available on the host
openclaw --version
```

---

## How It Works

```
1. Card created on the board (UI or API)    ──>  Card lands in Planned
2. Start clicked (or auto-assigned)         ──>  OpenClaw agent receives task + resource path
3. Agent runs                               ──>  Card → In Progress | terminal streams live to UI
4. Agent proposes changes                   ──>  Card → Propose | auto-review pass begins
5. Review completes                         ──>  Card → Review | agent self-checks the proposal
6. Human notified via Slack                 ──>  "Card X is awaiting your approval"
7a. Human approves                          ──>  Card → Approval → Done | OpenClaw wake notification sent
7b. Human rejects (with notes)             ──>  Card → In Progress | agent retries with feedback
8. Auto-approve cards                       ──>  Skip steps 6–7; move directly Propose → Done
```

### Task Flow Diagram

```
             ┌──────────┐
             │ Planned  │  <── Created via board UI or API
             └────┬─────┘
                  │ Start (manual click or role-based auto-assign)
             ┌────▼──────────┐
             │  In Progress  │  OpenClaw agent running
             │               │  Live terminal output in browser
             └────┬──────────┘
                  │ Agent proposes
             ┌────▼──────────┐
             │    Propose    │  Agent self-review of proposed changes
             └────┬──────────┘
                  │
             ┌────▼──────────┐
             │    Review     │  Automated checks complete
             │               │  Slack notification → human
             └────┬──────────┘
                  │
             ┌────▼──────────┐
             │    Action     │  Human reviews and decides
             └──┬────────┬───┘
          pass  │        │  reject (with notes)
           ┌────▼──┐  ┌──▼────────────┐
           │  Done │  │  In Progress  │  Agent retries with feedback
           └───────┘  └───────────────┘

  Auto-approve cards skip Review + Approval → Propose → Done directly.
```

---

## Resource Safety Gate

Every card must have a **Resource** set before an OpenClaw agent will execute. A resource is the file path, repository root, or URL the agent should operate on. This prevents agents from running without a known scope.

**Set via the board UI:** Card detail panel → Resource field.

**Set via API at card creation:**
```bash
curl -X POST http://localhost:8787/api/cards \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Refactor auth module",
    "role": "Developer",
    "resource": "/projects/my-app/src/auth"
  }'
```

**Set via API on an existing card:**
```bash
curl -X PATCH http://localhost:8787/api/cards/<id> \
  -H 'Content-Type: application/json' \
  -d '{"resource": "/projects/my-app/src/auth"}'
```

**Fallback chain:** `card.resource` → description `## Resource` section → **execution blocked**

---

## Docker Setup

### docker-compose.yml

```yaml
services:
  murmuration:
    build: .
    image: murmuration:latest
    container_name: murmuration
    restart: unless-stopped
    ports:
      - "${PORT:-8787}:8787"
    environment:
      - NODE_ENV=production
      - HOST=0.0.0.0
      - PORT=8787
      - SECRET_KEY=${SECRET_KEY}
      - DB_PATH=/data/murmuration.sqlite
      - LOGS_DIR=/data/logs
      - OPENCLAW_CONFIG=${OPENCLAW_CONFIG:-}
      - AGENT_RELAY_URL=http://host.docker.internal:8788
      - SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-}
      - SLACK_NOTIFY_CHANNEL=${SLACK_NOTIFY_CHANNEL:-}
    volumes:
      - murmuration-data:/data
      # Optional: bind host projects into /data/workspace (see Configuration → Storage)
    extra_hosts:
      - "host.docker.internal:host-gateway"
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8787/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

volumes:
  murmuration-data:
```

### Dockerfile

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:22-alpine AS runtime
WORKDIR /app
RUN apk add --no-cache curl
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json .
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:8787/api/health || exit 1
CMD ["node", "server/index.js"]
```

### OpenClaw Agent Access from Docker

OpenClaw runs on the **host machine**, not inside the container. Murmuration uses a lightweight relay process on the host to spawn OpenClaw in the correct working directory and stream output back to the container.

**Start the relay on the host before starting the container:**

```bash
node relay/relay.js --port 8788
```

The relay inherits your full host environment — OpenClaw credentials, config, workspace paths, and any environment variables OpenClaw needs are all available automatically.

```yaml
# docker-compose.yml already includes:
environment:
  - AGENT_RELAY_URL=http://host.docker.internal:8788
```

> See `docs/docker-agent-access.md` for relay security notes and advanced configuration.

---

## Configuration

```bash
cp .env.example .env
# Edit .env with your values
```

### Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SECRET_KEY` | ✅ | — | Session signing secret. Generate: `openssl rand -hex 32` |
| `PORT` | | `8787` | Host port for the dashboard |
| `HOST` | | `0.0.0.0` | Bind address. Use `127.0.0.1` for localhost-only |
| `DB_PATH` | | `/data/murmuration.sqlite` | SQLite database path (inside container) |
| `LOGS_DIR` | | `/data/logs` | Agent terminal log storage (inside container) |
| `OPENCLAW_CONFIG` | | — | Path to `openclaw.json` for gateway wake integration |
| `AGENT_RELAY_URL` | ✅ | — | URL of the host relay process |
| `SLACK_WEBHOOK_URL` | | — | Slack incoming webhook for review notifications |
| `SLACK_NOTIFY_CHANNEL` | | — | Slack channel to post review notifications to |
| `SCHEDULER_TICK_MS` | | `30000` | How often the scheduler checks for due occurrences (ms) |

### .env.example

```dotenv
# === Required ===
SECRET_KEY=replace_me_with_openssl_rand_hex_32

# === Server ===
PORT=8787
HOST=0.0.0.0

# === Storage ===
DB_PATH=/data/murmuration.sqlite
LOGS_DIR=/data/logs

# === OpenClaw ===
OPENCLAW_CONFIG=
AGENT_RELAY_URL=http://host.docker.internal:8788

# === Slack Notifications (outbound only) ===
SLACK_WEBHOOK_URL=
SLACK_NOTIFY_CHANNEL=#murmuration-review
```

---

## Role & Task Type Configuration

Open **Settings** in the board UI to configure agent routing:

| Section | Description |
|---|---|
| **Roles** | Define roles: Developer, Trainer, Writer, or custom |
| **Task Types** | Define task types per role: code development, training run, content draft, etc. |
| **Auto-assign** | Toggle automatic role → agent routing |
| **Model Type** | Assign preferred model type (Thinking / Standard) per role and task type |
| **Auto-approve Rules** | Define which task types skip human approval |

### Example Default Routing

| Role | Task Type | Model Type | Auto-approve |
|---|---|---|---|
| Developer | Code Development | Thinking | No |
| Developer | Testing | Thinking | No |
| Trainer | Training Run | Standard | No |
| Writer | Social Media Post | Standard | Yes |
| Writer | Long-form Content | Thinking | No |

---

## Slack Notifications

Murmuration sends **outbound-only** Slack notifications. It does not accept tasks or commands from Slack.

Notifications are sent when:
- A card moves to the **Review** column (agent review complete, human check needed)
- A card moves to the **Approval** column (awaiting final human sign-off)
- A card is **rejected** and reverts to In Progress
- A card reaches **Done** or **Stopped**

**Example notification:**

```
🔍 Review needed — "Refactor auth module"
Role: Developer · Resource: /projects/my-app/src/auth
The agent has proposed changes and is ready for your review.
→ Open in Murmuration: http://192.168.1.50:8787/cards/abc123
```

Configure via `.env`:
```dotenv
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
SLACK_NOTIFY_CHANNEL=#murmuration-review
```

---

## API Reference

The REST API supports programmatic card creation and agent control. The board UI is the primary interface; the API is for automation and integration.

### Cards

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/cards` | List all cards (optional `?status=Planned`) |
| `GET` | `/api/cards/search?q=keyword` | Full-text search across all card fields |
| `POST` | `/api/cards` | Create a card |
| `PATCH` | `/api/cards/:id` | Update card fields |
| `DELETE` | `/api/cards/:id` | Delete card and logs |
| `POST` | `/api/cards/purge?status=Done` | Bulk delete by status |

### Agent Control

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/cards/:id/run` | Start OpenClaw agent on this card |
| `POST` | `/api/cards/:id/stop` | Kill the running agent |
| `POST` | `/api/cards/:id/approve` | Approve card (moves to Done) |
| `POST` | `/api/cards/:id/reject` | Reject card (reverts to In Progress with notes) |
| `GET` | `/api/cards/:id/terminal` | Stream terminal output (`?lines=200`) |
| `GET` | `/api/cards/:id/logs` | Card event history |

### Schedules (one-off & recurring)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/schedules` | List schedules (with cached `nextRunAt`) |
| `POST` | `/api/schedules` | Create a schedule (one-off or recurring) |
| `GET` | `/api/schedules/:id` | Single schedule |
| `PATCH` | `/api/schedules/:id` | Update schedule fields |
| `DELETE` | `/api/schedules/:id` | Delete schedule (generated cards are kept) |
| `GET` | `/api/schedules/:id/occurrences` | Planned occurrences up to 1 year (`?until=ISO&limit=N`) |
| `GET` | `/api/schedules/:id/instances` | Cards generated by this schedule |
| `POST` | `/api/schedules/:id/run-now` | Materialize any currently-due occurrence immediately |
| `GET` | `/api/occurrences` | Global agenda across all schedules (`?until=ISO`) |

**Create a recurring schedule:**
```bash
curl -X POST http://localhost:8787/api/schedules \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Nightly dependency audit",
    "role": "Developer",
    "resource": "/data/workspace/my-app",
    "recurrence": "recurring",
    "cron": "0 2 * * *",
    "timezone": "Pacific/Auckland",
    "autoRun": true
  }'
```

**Create a one-off task scheduled for later:**
```bash
curl -X POST http://localhost:8787/api/schedules \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "Release notes draft",
    "role": "Writer",
    "recurrence": "once",
    "startDate": "2026-06-01T09:00:00.000Z"
  }'
```

When an occurrence is due, Murmuration creates a normal **Planned** card (linked to the schedule via `scheduleId` / `scheduledFor`). Agents that poll `GET /api/cards?status=Planned` pick these up exactly like manually-created cards.

### System

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/settings` | Get role/routing settings |
| `PUT` | `/api/settings` | Save settings |
| `POST` | `/api/wake` | Receive OpenClaw gateway wake notification |

### Wake Notifications

```
POST /api/wake
Content-Type: application/json

{ "event": "card.done", "cardId": "abc123", "title": "Refactor auth module" }
```

---

## Display on a Screen

Murmuration is designed to run on a dedicated always-on display.

### Any Device on Your Network

Navigate to `http://<host-ip>:8787` from any browser. No login required on a trusted local network.

### Apple TV

- **AirPlay mirror** — open the dashboard in Safari on a Mac or iPhone and AirPlay to Apple TV
- **Browser app** — install a browser app from the App Store and navigate to the dashboard URL
- **Apple Configurator 2** — supervise the Apple TV (free macOS app) and lock it to the dashboard URL as a kiosk display

### Dedicated Display Device (Recommended for Always-On)

A Raspberry Pi or old Mac Mini plugged directly into the TV via HDMI gives the most reliable always-on display without AirPlay latency or session drops:

```bash
# Raspberry Pi — Chromium in kiosk mode
chromium-browser --kiosk --noerrdialogs --disable-infobars \
  --app=http://<host-ip>:8787

# macOS — Chrome in kiosk mode
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --kiosk http://<host-ip>:8787
```

### Remote Access via Tailscale

```bash
tailscale up
# Access from anywhere: http://<tailscale-ip>:8787
```

---

## Architecture

```
murmuration/
├── server/
│   └── index.ts               # Express 5 API server
│                               #   SQLite (node:sqlite, zero config)
│                               #   OpenClaw relay communication
│                               #   OpenClaw gateway wake integration
│                               #   Slack outbound notification handler
├── src/
│   ├── App.tsx                # Kanban board + Settings modal
│   ├── App.css                # Dark theme (CSS variables)
│   ├── api.ts                 # API client + TypeScript types
│   └── components/
│       ├── Board.tsx          # 7-column kanban board
│       ├── Card.tsx           # Card with drag support
│       ├── CardDetail.tsx     # Detail panel
│       ├── TerminalViewer.tsx # Live agent output stream
│       ├── RoleSettings.tsx   # Role + task type configuration
│       └── ApprovalPanel.tsx  # Human review/approval UI
├── relay/
│   └── relay.js               # Host-side relay — spawns OpenClaw, streams output
├── templates/
│   └── AGENTS-murmuration.md  # AGENTS.md rules for agent self-registration
├── scripts/
│   └── setup.mjs              # AGENTS.md prepend setup
├── docs/
│   ├── docker-agent-access.md # Relay setup and security
│   ├── slack-notifications.md # Slack webhook configuration
│   └── display-setup.md       # TV and screen display options
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── README.md
```

### Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Backend | Express 5 + Node.js 22 |
| Database | SQLite (`node:sqlite`) |
| Agent Execution | OpenClaw (via host relay process) |
| Notifications | Slack Incoming Webhooks (outbound only) |
| Container | Docker + Docker Compose v2 |
| Persistence | Named Docker volume |

---

## Security

Murmuration is a **self-hosted, local network tool**. It is not designed for public internet exposure without additional hardening.

- **No authentication by default** — suitable for a trusted home or office network. Set `HOST=127.0.0.1` to restrict to localhost if needed.
- **Add a reverse proxy** before exposing to the internet. Caddy with basic auth is the simplest option.
- **Relay process scope** — the relay inherits the host user's environment. Run it as a limited user if your security posture requires it.
- **Docker volume** — the SQLite database and agent logs are stored in a named volume. Include it in your backup routine.
- **Slack webhook URL** — treat this as a secret; store it in `.env`, never hardcode it.

---

## Operations

```bash
# Start
docker compose up -d

# Stop
docker compose down

# View logs
docker compose logs -f

# Update to latest build
docker compose build --no-cache && docker compose up -d

# Health check
curl http://localhost:8787/api/health

# Backup database
docker compose exec murmuration \
  sqlite3 /data/murmuration.sqlite .dump > murmuration-backup-$(date +%Y%m%d).sql

# Restore database
cat murmuration-backup.sql | docker compose exec -T murmuration \
  sqlite3 /data/murmuration.sqlite
```

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| `pull access denied for murmuration` | Compose tried Docker Hub | Use `docker compose up -d --build` (image is built locally) |
| `overlayfs/snapshots/... no such file` or `metadata*.db: input/output error` | Corrupted Docker Desktop cache / full disk | Quit Docker Desktop → `docker builder prune -af` → reopen → retry; if needed Troubleshoot → **Clean / Purge data** |
| `Cannot connect to the Docker daemon` | Docker Desktop not running | Start Docker Desktop and wait until it is ready |
| Dashboard not loading | Container not running | `docker compose up -d --build && docker compose logs` |
| Port 8787 already in use | Port conflict | Set `PORT=9000` in `.env` |
| Dashboard not reachable from TV | Wrong bind address | Ensure `HOST=0.0.0.0` in `.env` |
| Agent won't start | No resource set | Set resource in card detail panel |
| Agent won't start | Relay not running | Start `node relay/relay.js --port 8788` on host |
| Relay can't find OpenClaw | OpenClaw not on host PATH | Verify `openclaw --version` runs on the host |
| Slack notifications not arriving | Webhook URL missing | Set `SLACK_WEBHOOK_URL` in `.env` |
| Card stuck in Review | Auto-approve off, human action needed | Open card → Approve or Reject |

---

## Roadmap

- [ ] Authentication — Passkey or simple token-based, for Tailscale-exposed installs
- [ ] Board templates — pre-configured column and role setups for common workflows
- [ ] Agent performance metrics — task duration, retry count, success rate per agent
- [ ] Card dependencies — block a card until another is Done
- [x] Scheduled / recurring cards — cron-style task creation (see [Scheduling](#scheduling--one-off--recurring-tasks))
- [ ] Export board snapshot — Markdown or CSV dump of all cards
- [ ] Mobile view — optimised layout for quick approval decisions on a phone

---

## Contributing

1. Fork the repo and create a feature branch
2. Follow the existing TypeScript style (ESLint config provided)
3. Add tests for new API endpoints (`/tests`)
4. Update this README and relevant `/docs` files for any new features or config
5. Open a PR with a clear description of what changed and why

---

## Acknowledgements

- Built for the [OpenClaw](https://github.com/topics/openclaw) ecosystem
- Named after the emergent, coordinated movement of starling murmurations — many agents, one flow

---

*Murmuration — because great things happen when agents move together.*