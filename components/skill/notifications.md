# Murmuration ↔ OpenClaw notifications

Two directions:

| Direction | Mechanism | Status |
| --- | --- | --- |
| **Agent → Murmuration** | `POST /api/wake` | Implemented (`server/wake.ts` applies workflow) |
| **Murmuration → Gateway** | HTTP POST to OpenClaw gateway on Done/Stopped | Planned (`OPENCLAW_GATEWAY_URL`) |
| **Murmuration → Agent (run)** | Host relay spawns `openclaw` | Implemented (`AGENT_RELAY_URL` + [relay.js](../docker/relay/relay.js)) |

## 1. Environment variables (agent host)

Add to the agent process environment or `openclaw.json` agent env:

```bash
export MURMURATION_API_URL="http://localhost:8787/api"
export MURMURATION_AGENT_NAME="openclaw-dev"   # must match Configuration → Agents
```

Docker Desktop / Linux container reaching host API:

```bash
export MURMURATION_API_URL="http://host.docker.internal:8787/api"
```

## 2. Wake events (agent → Murmuration)

`POST /api/wake` body:

```json
{
  "event": "card.propose",
  "cardId": "uuid",
  "agent": "openclaw-dev",
  "title": "optional",
  "summary": "optional markdown",
  "status": "optional target status hint"
}
```

| `event` | When to send |
| --- | --- |
| `card.propose` | Agent finished work; ready for review pipeline |
| `card.progress` | Optional heartbeat / log marker |
| `card.failed` | Unrecoverable error; include `summary` |
| `card.done` | Agent believes card complete (operator may still approve) |

Example from shell after work:

```bash
node -e "
fetch(process.env.MURMURATION_API_URL + '/wake', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    event: 'card.propose',
    cardId: process.env.CARD_ID,
    agent: process.env.MURMURATION_AGENT_NAME,
    summary: 'Task complete'
  })
}).then(r => r.json()).then(console.log);
"
```

## 3. Agent directory hook (recommended)

Copy [hooks/murmuration-notify.mjs](./hooks/murmuration-notify.mjs) into each agent directory, e.g. `agent_kereru/hooks/murmuration-notify.mjs`.

Wire it in the agent’s `AGENTS.md` or OpenClaw hook manifest (exact hook filename depends on your OpenClaw version — common patterns: `hooks/on-complete.mjs`, `hooks/after-turn.mjs`).

**Minimal inline hook** (call after you finish a Murmuration task):

```javascript
import { notifyMurmuration } from "./hooks/murmuration-notify.mjs";

await notifyMurmuration({
  event: "card.propose",
  cardId: process.env.MURMURATION_CARD_ID,
  summary: "Work finished; see terminal log",
});
```

## 4. Gateway → agent (Murmuration outbound)

When `OPENCLAW_GATEWAY_URL` is set on the Murmuration server, it will POST wake-style payloads to the gateway on card **Done** / **Stopped** (see [solutiondesign.md](../../solutiondesign.md#82-gateway-wake)).

Gateway-side handler (add to your bridge or gateway plugin):

```javascript
// Example: handle incoming Murmuration wake on gateway
export async function onMurmurationWake(payload) {
  const { event, cardId, title } = payload;
  if (event === "card.done" || event === "card.stopped") {
    // Route to default agent or card.assignedAgent session
    await gateway.injectSystemMessage({
      text: `Murmuration: ${event} — ${title} (${cardId})`,
    });
  }
}
```

## 5. Polling fallback (no hooks)

If hooks are unavailable, poll while idle:

```bash
while true; do
  curl -s "$MURMURATION_API_URL/cards?status=Planned" \
    | jq -r --arg a "$MURMURATION_AGENT_NAME" \
      '.[] | select(.assignedAgent == $a) | .id' \
    | head -1
  sleep 60
done
```

## 6. Relay completion callback (host)

When using [relay.js](../docker/relay/relay.js), the relay POSTs to Murmuration when the OpenClaw process exits:

```
POST /api/wake
{ "event": "card.propose", "cardId": "...", "exitCode": 0 }
```

Configure relay with `MURMURATION_API_URL` (see relay file header).

## Checklist

- [ ] Agent registered in Murmuration settings (`agents[].name`)
- [ ] `MURMURATION_API_URL` set on host running OpenClaw
- [ ] `murmuration-notify.mjs` copied to agent `hooks/`
- [ ] `AGENTS.md` includes [AGENTS-snippet.md](./AGENTS-snippet.md)
- [ ] Relay running if Murmuration runs in Docker (`node components/docker/relay/relay.js`)
