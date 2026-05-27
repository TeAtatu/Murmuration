import { v4 as uuidv4 } from "uuid";
import type { Card, CardStatus } from "./types.js";
import { CARD_STATUSES } from "./types.js";
import { addEvent, updateCard } from "./db.js";

/** Board column order (left → right), REQ-110001. */
export const COLUMN_ORDER: readonly CardStatus[] = CARD_STATUSES;

/**
 * Non-adjacent jumps: cancel, auto-approve shortcut, reject loop, reopen stopped card.
 * All other manual moves are one column left or right on the board.
 */
const SPECIAL_TRANSITIONS: ReadonlyArray<readonly [CardStatus, CardStatus]> = [
  ["Planned", "Stopped"],
  ["In Progress", "Stopped"],
  ["Propose", "Done"],
  ["Approval", "In Progress"],
  ["Stopped", "Planned"],
];

function columnIndex(status: CardStatus): number {
  return COLUMN_ORDER.indexOf(status);
}

export function canTransition(from: CardStatus, to: CardStatus): boolean {
  if (from === to) return false;
  const fromIdx = columnIndex(from);
  const toIdx = columnIndex(to);
  if (fromIdx < 0 || toIdx < 0) return false;

  // REQ-110004: drag one column forward (right) or back (left)
  if (Math.abs(fromIdx - toIdx) === 1) return true;

  return SPECIAL_TRANSITIONS.some(([a, b]) => a === from && b === to);
}

export function allowedTargets(from: CardStatus): CardStatus[] {
  return COLUMN_ORDER.filter((to) => canTransition(from, to));
}

export function transitionCard(
  card: Card,
  to: CardStatus,
  eventType = "status_change",
  extra?: Record<string, unknown>,
): Card {
  const from = card.status;
  if (!canTransition(from, to) && eventType === "status_change") {
    throw new Error(`Invalid transition ${from} → ${to}`);
  }
  card.status = to;
  card.updatedAt = new Date().toISOString();
  updateCard(card);
  addEvent({
    id: uuidv4(),
    cardId: card.id,
    type: eventType,
    payload: { from, to, ...extra },
    createdAt: new Date().toISOString(),
  });
  return card;
}
