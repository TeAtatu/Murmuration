# Murmuration — Docker deployment

Run the Kanban UI and API in a container. **OpenClaw stays on the host** and is reached through a small relay process.

## Quick start

From the **Murmuration repository root**:

```bash
# 1. Configure environment
cp components/docker/.env.example components/docker/.env
# Edit components/docker/.env — set SECRET_KEY (openssl rand -hex 32)

# 2. Build and start (either command)
docker compose up -d --build
# or: npm run docker:up

# 3. Start the host relay (separate terminal)
npm run relay
# Without OpenClaw installed: npm run relay:mock

# 4. Open the dashboard
open http://localhost:8787
```

Root [docker-compose.yml](../../docker-compose.yml) includes this folder’s compose file for `docker compose up` from the repo root.

## Architecture

```text
Browser :8787 ──► Docker (murmuration) ──► SQLite in volume /data
                        │
                        │ AGENT_RELAY_URL
                        ▼
              host.docker.internal:8789
                        │
                        ▼
              relay.js (host) ──► openclaw CLI
```

| Port | Service |
| --- | --- |
| **8787** | Murmuration UI + API (container) |
| **8789** | Agent relay (host, default in compose) |

Dev without Docker: `npm run dev` — UI **8787**, API **8788** (Vite proxy).

### npm scripts

| Script | Command |
| --- | --- |
| `npm run docker:up` | Build and start container |
| `npm run docker:down` | Stop container |
| `npm run relay` | Host relay on port 8789 |
| `npm run relay:mock` | Relay simulates completion (no `openclaw` binary) |

## Files

| File | Purpose |
| --- | --- |
| [docker-compose.yml](./docker-compose.yml) | Service definition, volumes, healthcheck |
| [Dockerfile](./Dockerfile) | Multi-stage build (UI + API) |
| [.env.example](./.env.example) | Environment template |
| [relay/relay.js](./relay/relay.js) | Host-side OpenClaw launcher (stub + extension point) |

## Environment variables

See [.env.example](./.env.example). Important:

| Variable | Required | Description |
| --- | --- | --- |
| `SECRET_KEY` | yes | Random string for future session signing |
| `PORT` | no | Host port mapped to container (default 8787) |
| `DATA_DIR` | no | Inside container: `/data` (volume) |
| `AGENT_RELAY_URL` | yes for runs | `http://host.docker.internal:8789` |
| `OPENCLAW_GATEWAY_URL` | no | Gateway URL for outbound wake (future) |
| `SLACK_WEBHOOK_URL` | no | Review notifications |

## Data persistence

Everything the app needs to survive a container replacement lives under **`/data`** (one named volume):

| Path | Contents |
| --- | --- |
| `/data/murmuration.sqlite` | Cards and events |
| `/data/settings.json` | Configuration (including storage paths) |
| `/data/logs/` | Per-card agent output |
| `/data/workspace/` | Project paths referenced by resources |

There is **no** mount of `$HOME`. Optional host project access:

1. **Configuration → Storage** — set *Host workspace root* to your host projects directory.
2. **docker-compose** — optionally bind that directory (commented example in `docker-compose.yml`):
   ```yaml
   # - /Users/you/projects:/data/workspace:ro
   ```
3. Resource paths on cards use container paths, e.g. `/data/workspace/my-app`.

### Backup

```bash
docker compose -f components/docker/docker-compose.yml exec murmuration \
  sh -c 'sqlite3 $DB_PATH .dump' > murmuration-backup.sql
```

## Host relay

OpenClaw must be on the host `PATH`:

```bash
openclaw --version
node components/docker/relay/relay.js --port 8789
```

The relay:

- Accepts run requests from the API (`AGENT_RELAY_URL`)
- Sets cwd from card `resource` when it is a directory
- Streams stdout/stderr to log files under `/data/logs`
- POSTs `card.propose` (or `card.failed`) to `/api/wake` on exit

Set on the host:

```bash
export MURMURATION_API_URL=http://localhost:8787/api
```

## OpenClaw agent access

Configure **Storage → Host workspace root** in the UI so container workspace paths map to the host when the relay runs OpenClaw. See [skill/notifications.md](../skill/notifications.md) for agent hooks and wake events.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| UI loads, run fails | Start relay on host; check `AGENT_RELAY_URL` |
| `RESOURCE_REQUIRED` | Set resource on card before run |
| Health check failing | `curl http://localhost:8787/api/health` |
| Agent cannot reach API from container | Use `host.docker.internal:8787` |

## Production notes

- Bind to LAN: publish port `8787` only on trusted networks
- Run relay as a non-root user if possible
- Rotate `SECRET_KEY` and Slack webhook if leaked
