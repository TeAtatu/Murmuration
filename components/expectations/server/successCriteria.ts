import type { SuccessCriterion } from "./types.js";

/** Default intro when none is stored (template-requirements.md). */
export const DEFAULT_SUCCESS_CRITERIA_INTRO =
  "Each line is a single, testable statement. All must be true for this requirement to be **done**.\n\nUse the format: `[SC-{n}]` followed by a clear outcome.";

export const SC_TEXT_PLACEHOLDER = "Describe the verifiable outcome here.";

const SC_LINE_RE = /^-\s+\[([ xX])\]\s+\[SC-(\d+)\]\s+(.+)$/;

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

/** REQ-RQ0008: parse `## Success criteria` section body. */
export function parseSuccessCriteria(block: string): {
  intro: string;
  items: SuccessCriterion[];
} {
  const lines = block.split("\n");
  const introLines: string[] = [];
  const items: SuccessCriterion[] = [];
  for (const line of lines) {
    const m = line.match(SC_LINE_RE);
    if (m) {
      items.push({
        n: parseInt(m[2], 10),
        checked: m[1].toLowerCase() === "x",
        text: m[3].trim(),
      });
    } else if (!line.startsWith("- [") && line.trim()) {
      introLines.push(line);
    }
  }
  return { intro: introLines.join("\n").trim(), items };
}

/** REQ-RQ0008: serialize success criteria block (intro + checklist lines). */
export function serializeSuccessCriteria(
  intro: string,
  items: SuccessCriterion[],
): string {
  const scIntro = intro.trim() || DEFAULT_SUCCESS_CRITERIA_INTRO;
  const scLines = [...items]
    .sort((a, b) => a.n - b.n)
    .map((sc) => `- [${sc.checked ? "x" : " "}] [SC-${sc.n}] ${sc.text}`);
  return `${scIntro}\n\n${scLines.join("\n")}`;
}

type PushIssue = (rule: string, message: string, severity: "error" | "warning") => void;

/** REQ-RQ0008: validation rules for success criteria (called from REQ-RQ0005). */
export function validateSuccessCriteria(
  criteria: SuccessCriterion[],
  mode: "save" | "index",
  push: PushIssue,
): void {
  if (criteria.length === 0) {
    push(
      "successCriteria",
      "Success criteria section must include at least one [SC-n] item.",
      mode === "save" ? "error" : "warning",
    );
    return;
  }
  if (!criteria.some((s) => s.n === 1)) {
    push(
      "successCriteria.sc1",
      "Success criteria must include at least [SC-1].",
      mode === "save" ? "error" : "warning",
    );
  }
  for (const item of criteria) {
    if (!item.text?.trim()) {
      push(
        `successCriteria.sc${item.n}`,
        `[SC-${item.n}] must have description text.`,
        "error",
      );
    }
  }
}
