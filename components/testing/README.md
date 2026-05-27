# Testing

## Summary

| | |
| --- | --- |
| **Component** | Testing (supporting) |
| **Area** | Templates and conventions for tests derived from requirements |

## Purpose

This folder is **not** a runtime feature of Murmuration. It holds shared formats for turning requirement **success criteria** into test scenarios and automated tests.

## Contents

| File | Use |
| --- | --- |
| [template-testscenario.md](./template-testscenario.md) | Structure for `TS-n` scenarios linked to `[SC-n]` |

Test scenarios may live inside a `REQ-*.md` file or in separate files under a component’s `requirements/` folder — pick one convention per project and document it here when decided.

## Conventions

- Name automated tests: `{REQ-ID}_SC-{n}_{short_description}` (e.g. `REQ-110001_SC-1_board_shows_five_columns`).
- Every `[SC-n]` should map to at least one scenario before a REQ is marked done.
- See [solutiondesign.md §14](../../solutiondesign.md#14-testing-strategy) for test levels (unit / API / integration).

## Related documents

- [expectations/template-requirements.md](../expectations/template-requirements.md) — success criteria source
- [../README.md](../README.md) — component index
