# Murmuration API reference (agents)

Base: `{MURMURATION_API_URL}` default `http://localhost:8787/api`

All requests: `Content-Type: application/json`. Errors: `{ "error": string, "code"?: string }`.

## Cards

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/cards` | List cards; `?status=Planned` |
| `GET` | `/cards/search?q=` | Search title/description |
| `GET` | `/cards/:id` | Single card |
| `POST` | `/cards` | Create `{ "title", "description?", "role?", "resource?" }` |
| `PATCH` | `/cards/:id` | Update fields (status only if transition allowed) |
| `DELETE` | `/cards/:id` | Delete card |

### Card object (fields agents care about)

| Field | Description |
| --- | --- |
| `id` | UUID |
| `title` | Short label |
| `description` | Markdown task brief |
| `status` | Workflow state |
| `role` | e.g. Developer |
| `taskType` | e.g. Code Development |
| `assignedAgent` | OpenClaw agent name |
| `modelType` | `Thinking` or `Standard` |
| `resource` | Path, repo root, or URL — **required before run** |
| `rejectionNotes` | Human feedback on reject |
| `approvalMode` | `manual` or `auto` |

## Agent execution

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/cards/:id/run` | Start agent (→ `In Progress`) |
| `POST` | `/cards/:id/stop` | Stop agent (→ `Stopped`) |
| `POST` | `/cards/:id/approve` | Approve (→ `Done`) |
| `POST` | `/cards/:id/reject` | Body `{ "notes": "..." }` → `In Progress` |
| `GET` | `/cards/:id/terminal?lines=200` | Plain-text log tail |
| `GET` | `/cards/:id/logs` | Event history JSON |

### Run example

```bash
curl -s -X POST "$MURMURATION_API_URL/cards/$CARD_ID/run"
```

Fails with `400` / `RESOURCE_REQUIRED` if `resource` is empty.

## Settings

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/settings` | Roles, agents, resources, autoAssign |
| `PUT` | `/settings` | Operator-only; validates schema v2 |

## System

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | `{ "status": "ok", "manifest": true }` |
| `POST` | `/wake` | Agent/gateway → Murmuration notifications (see [notifications.md](./notifications.md)) |

## Resource resolution (before run)

1. `card.resource` if set
2. Else `## Resource` section in `description`
3. Else blocked

## Example: fetch planned work for this agent

```bash
AGENT_NAME="openclaw-dev"
curl -s "$MURMURATION_API_URL/cards?status=Planned" \
  | jq --arg a "$AGENT_NAME" '[.[] | select(.assignedAgent == $a or .assignedAgent == "")]'
```

## Example: report proposal ready

```bash
curl -s -X POST "$MURMURATION_API_URL/wake" \
  -H 'Content-Type: application/json' \
  -d '{
    "event": "card.propose",
    "cardId": "'"$CARD_ID"'",
    "agent": "'"$AGENT_NAME"'",
    "summary": "Implemented auth refactor; ready for review"
  }'
```

Murmuration records the event; workflow transitions may be applied by the server or operator UI depending on deployment.
