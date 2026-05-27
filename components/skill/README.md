# Murmuration — OpenClaw skill (component)

Markdown instructions and hook snippets for OpenClaw agents working with Murmuration.

## Canonical registry

The **OpenClaw-packaged skill** lives in the shared Skills repository:

**`Git_OpenClaw/Skills/murmuration/murmuration-kanban/`**

Register that path in `openclaw.json` → `skills.load.extraDirs`. See [Skills/murmuration/README.md](../../../Skills/murmuration/README.md).

This `components/skill/` folder mirrors the same content for Murmuration development. When editing, update **both** trees (or copy hooks/references from here into Skills after changes).

## Contents

| File | Purpose |
| --- | --- |
| [SKILL.md](./SKILL.md) | Skill body (Cursor / docs) |
| [murmuration-api.md](./murmuration-api.md) | REST API reference |
| [notifications.md](./notifications.md) | Wake events, relay, gateway |
| [AGENTS-snippet.md](./AGENTS-snippet.md) | Paste into agent `AGENTS.md` |
| [hooks/](./hooks/) | `murmuration-notify.mjs`, `murmuration-poll-planned.mjs` |

## Quick install

```json
{
  "skills": {
    "load": {
      "extraDirs": ["/path/to/Git_OpenClaw/Skills/murmuration/murmuration-kanban"]
    },
    "entries": {
      "murmuration-kanban": { "enabled": true }
    }
  }
}
```

Per agent: copy `hooks/murmuration-notify.mjs` → `agent_<name>/hooks/` and add [AGENTS-snippet.md](./AGENTS-snippet.md) to `AGENTS.md`.

## Related

| Component | Role |
| --- | --- |
| [docker/](../docker/) | Container + host relay |
| [configuration/](../configuration/) | Agent registry in settings |
