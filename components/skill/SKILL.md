---
name: murmuration
description: >-
  Work with the Murmuration Kanban API — list and update cards, report completion
  via wake events, and respect resource and workflow rules. Use when the user
  mentions Murmuration, Kanban cards, task board, or card approval workflow.
---

# Murmuration

Murmuration is a self-hosted Kanban board that routes work to OpenClaw agents. Agents read tasks from the API, execute on a **resource** path, and report status back via HTTP.

## When to use this skill

- User asks to check, create, or update cards on Murmuration
- User says a card is “In Progress”, “awaiting approval”, or “Planned”
- You need to notify Murmuration that work finished or failed
- You are starting work that was assigned via `assignedAgent` matching your OpenClaw id

## Base URL

| Environment | API base |
| --- | --- |
| Docker (default) | `http://localhost:8787/api` |
| Dev (API only) | `http://localhost:8788/api` |

Set `MURMURATION_API_URL` in the agent environment (see [notifications.md](./notifications.md)).

## Core rules

1. **Resource required** — Never call `POST /cards/:id/run` without a resolved `resource` (path, repo root, or URL).
2. **Workflow** — Status order: `Planned` → `In Progress` → `Propose` → `Review` → `Approval` → `Done`. Use dedicated endpoints (`/run`, `/approve`, `/reject`) instead of arbitrary status jumps.
3. **Agent identity** — Your OpenClaw agent `id` / `name` must appear in Murmuration settings (`GET /settings` → `agents[]`) and match `card.assignedAgent` when auto-assign is off.
4. **Rejection loop** — If the card has `rejectionNotes`, read them before retrying; include fixes in your work summary.

## Typical agent workflow

```text
GET /cards?status=Planned          # or receive wake for a specific cardId
GET /cards/:id                     # title, description, resource, role, taskType
POST /cards/:id/run                # only if you are the assigned agent and resource is set
# ... do work on card.resource ...
POST /api/wake (card.propose)      # tell board agent finished proposal phase
# human approves via UI, or auto-approve path applies
```

## Settings

`GET /settings` returns roles, task types, model types (`Thinking` | `Standard`), `autoAssign`, `agents[]`, and `resources[]`. Use `roles[].agentId` to know which agent id Murmuration expects for each role.

## Detailed references

- [murmuration-api.md](./murmuration-api.md) — full endpoint list and examples
- [notifications.md](./notifications.md) — wake payloads and hook installation
- [AGENTS-snippet.md](./AGENTS-snippet.md) — rules block for `AGENTS.md`

## Do not

- Commit Slack webhooks or `SECRET_KEY` into the repo
- Run agents inside the Murmuration container (OpenClaw runs on the **host** via relay — see [docker/README.md](../docker/README.md))
- PATCH card status to skip workflow gates (use `/run`, `/approve`, `/reject`)
