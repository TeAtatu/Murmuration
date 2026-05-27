# Paste into agent AGENTS.md

Add this section to each OpenClaw agent that receives Murmuration tasks (e.g. `agent_kereru/AGENTS.md`).

---

## Murmuration integration

You may receive work from **Murmuration**, a Kanban board that assigns cards by role and agent name.

### Environment

- `MURMURATION_API_URL` — default `http://localhost:8787/api` (use `http://host.docker.internal:8787/api` from inside Docker)
- `MURMURATION_AGENT_NAME` — must match your agent id in Murmuration Configuration
- `MURMURATION_CARD_ID` — set when a run starts (relay or operator)

### Rules

1. Before starting work, `GET /cards/{id}` and confirm `resource` is set; operate only inside that path or URL.
2. Read `rejectionNotes` on retry after human reject.
3. When work is ready for human review, call `notifyMurmuration({ event: "card.propose", cardId, summary })` (see `hooks/murmuration-notify.mjs`).
4. Do not mark cards Done yourself unless auto-approve applies; humans approve via the board UI.
5. On failure, send `event: "card.failed"` with a clear `summary`.

### Skill

Load the **murmuration** skill from `Murmuration/components/skill/` for API details.

---
