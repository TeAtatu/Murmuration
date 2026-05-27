# Expectations

Requirement maintenance UI — add, view, and edit `REQ-*.md` files using [template-requirements.md](./template-requirements.md). Designed to be **reusable across projects**; Murmuration wiring is in [murmuration.manifest.json](./murmuration.manifest.json).

## Run locally

```bash
cd components/expectations
npm install
npm run dev
```

Open **http://localhost:5173** (UI proxies API on port **8791**).

| Env | Purpose |
| --- | --- |
| `EXPECTATIONS_REPO_ROOT` | Repo root (auto-detected if unset) |
| `EXPECTATIONS_MANIFEST` | Path to manifest JSON |
| `EXPECTATIONS_PORT` | API port (default `8791`) |

## Layout

| Path | Role |
| --- | --- |
| `server/` | Express API — manifest, scan, parse, validate, read/write files |
| `src/` | React UI |
| `template-requirements.md` | Canonical REQ format |
| `murmuration.manifest.json` | Murmuration component paths |

| | |
| --- | --- |
| Component details | [requirements/README.md](./requirements/README.md) |
| Portable / reuse | [PORTABLE.md](./PORTABLE.md) |
| Template | [template-requirements.md](./template-requirements.md) |
| This component’s REQs | [requirements/](./requirements/) (`REQ-RQxxxx`) |
