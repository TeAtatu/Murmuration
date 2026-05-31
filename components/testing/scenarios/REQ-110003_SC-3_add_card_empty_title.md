# Test scenario: Add card with empty title shows feedback

| Field | Value |
| --- | --- |
| **Covers** | [REQ-110003](../../board/requirements/REQ-110003.md) SC-3 |
| **Type** | `e2e` |
| **Last run** | 2026-05-31 (in-browser, dev server) — PASS |

## Why

Regression fix. Previously **Add card** returned early on an empty/whitespace
title without any feedback, so the button appeared "broken" (nothing happened).
SC-3 requires a visible message and no card creation.

## Preconditions

- Board loaded at `/` (UI dev server on `http://localhost:8787`, API on `8788`).
- The "New card title" input is empty.

## Steps

1. Ensure the New card title input is blank.
2. Click **Add card**.

## Expected result

- An error banner appears reading **"Enter a title before adding a card"**.
- No `POST /api/cards` is sent and no new card is created (Planned column count is unchanged).
- No detail panel opens.

## Steps (happy path regression guard)

1. Type a title, e.g. `My test task`.
2. Click **Add card**.

## Expected result

- `POST /api/cards` returns 201; the card appears in **Planned**.
- The title input clears and the detail panel opens in edit mode for the new card.

## Implementation references

- `src/App.tsx` — `createCard()` sets an error when `newTitle.trim()` is empty.
