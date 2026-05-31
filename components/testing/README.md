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
| [scenarios/](./scenarios/) | Standalone scenario files named `{REQ-ID}_SC-{n}_{short_description}.md` |

**Project convention:** each requirement keeps its primary scenarios inside its
own `REQ-*.md`. When a scenario needs to be tracked or executed on its own (for
example a regression fix or a cross-component e2e check), add a standalone file
under [scenarios/](./scenarios/) named `{REQ-ID}_SC-{n}_{short_description}.md`
and link it back to the requirement it covers.

## Scenarios index

| File | Covers | Type |
| --- | --- | --- |
| [scenarios/REQ-110003_SC-3_add_card_empty_title.md](./scenarios/REQ-110003_SC-3_add_card_empty_title.md) | REQ-110003 SC-3 | `e2e` |
| [scenarios/REQ-130003_SC-7_schedules_calendar_default.md](./scenarios/REQ-130003_SC-7_schedules_calendar_default.md) | REQ-130003 SC-7, SC-8 | `e2e` |

## Conventions

- Name automated tests: `{REQ-ID}_SC-{n}_{short_description}` (e.g. `REQ-110001_SC-1_board_shows_five_columns`).
- Every `[SC-n]` should map to at least one scenario before a REQ is marked done.
- See [solutiondesign.md §14](../../solutiondesign.md#14-testing-strategy) for test levels (unit / API / integration).

## Related documents

- [expectations/template-requirements.md](../expectations/template-requirements.md) — success criteria source
- [../README.md](../README.md) — component index
