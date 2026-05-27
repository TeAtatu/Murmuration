# Expectations — portable design

The Expectations component manages structured requirement Markdown (`REQ-*.md`) through a UI. It is built so **the same approach works in other projects**, not only Murmuration.

## What is reusable (project-agnostic)

| Asset | Location | Notes |
| --- | --- | --- |
| Requirement template | [template-requirements.md](./template-requirements.md) | Section schema, writing principles |
| UI behaviour | _(future code)_ | List / add / view / edit; validate against template |
| File format | `REQ-*.md` | Markdown with fixed sections — no Murmuration-specific fields |

## What is project-specific (configuration)

Each host project supplies a **manifest** that tells Expectations where requirements live and how IDs are allocated.

**Murmuration:** [murmuration.manifest.json](./murmuration.manifest.json)

```json
{
  "projectName": "Murmuration",
  "templatePath": "components/expectations/template-requirements.md",
  "components": [
    { "id": "board", "label": "Board", "path": "components/board/requirements", "idPattern": "REQ-11xxxx" },
    { "id": "card", "label": "Card", "path": "components/card/requirements", "idPattern": "REQ-12xxxx" },
    { "id": "configuration", "label": "Configuration", "path": "components/configuration/requirements", "idPattern": "REQ-10xxxx" },
    { "id": "expectations", "label": "Expectations", "path": "components/expectations/requirements", "idPattern": "REQ-RQxxxx" }
  ]
}
```

### Manifest fields

| Field | Purpose |
| --- | --- |
| `projectName` | Display name in the UI |
| `templatePath` | Path to `template-requirements.md` (relative to repo root) |
| `components[].path` | Directory scanned for `REQ-*.md` |
| `components[].idPattern` | Human-readable ID convention for that area |
| `components[].label` | UI grouping label |

## Reusing in another project

1. Copy the `components/expectations/` folder (template + future UI code).
2. Add a manifest (e.g. `myapp.manifest.json`) with your component paths and ID patterns.
3. Point the Expectations app at the manifest (env var or config file — to be defined in `REQ-RQ0001`).
4. Keep **Murmuration product docs** (`README.md`, `solutiondesign.md`) out of the portable bundle unless that project is also Murmuration.

## Design constraints for implementers

- **No hard-coded Murmuration paths** in reusable code — read from manifest.
- **Template-driven forms** — section list parsed from or aligned with `template-requirements.md`; avoid Murmuration-only fields in the parser.
- **Filesystem or API backend** — abstract storage so the same UI can target a git repo or a requirements API.
- **Validation** — filename ↔ metadata ID match; required sections present; warn on empty success criteria.

## Related

- [requirements/README.md](./requirements/README.md) — Murmuration-specific Expectations scope
- [../README.md](../README.md) — Murmuration component index
