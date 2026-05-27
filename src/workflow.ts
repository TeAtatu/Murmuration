import type { CardStatus } from "./types";
import { STATUSES } from "./types";

/** Mirrors server/workflow.ts — board column order left → right. */
export const COLUMN_ORDER: readonly CardStatus[] = STATUSES;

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
  if (Math.abs(fromIdx - toIdx) === 1) return true;
  return SPECIAL_TRANSITIONS.some(([a, b]) => a === from && b === to);
}

export function allowedTargets(from: CardStatus): CardStatus[] {
  return COLUMN_ORDER.filter((to) => canTransition(from, to));
}
