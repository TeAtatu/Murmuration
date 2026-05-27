import type { SuccessCriterion } from "./types";

/** Mirrors server/successCriteria.ts (REQ-RQ0008). */
export const SC_TEXT_PLACEHOLDER = "Describe the verifiable outcome here.";

export function nextCriterionNumber(criteria: SuccessCriterion[]): number {
  if (criteria.length === 0) return 1;
  return Math.max(...criteria.map((c) => c.n)) + 1;
}

export function newCriterion(criteria: SuccessCriterion[]): SuccessCriterion {
  return {
    n: nextCriterionNumber(criteria),
    checked: false,
    text: SC_TEXT_PLACEHOLDER,
  };
}
