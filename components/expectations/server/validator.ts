import type {
  ManifestComponent,
  ParsedRequirement,
  RequirementPayload,
  ValidationIssue,
  ValidationResult,
} from "./types.js";
import { filenameToId } from "./parser.js";
import { validateSuccessCriteria } from "./successCriteria.js";

function idPatternToRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/x/gi, "\\d");
  return new RegExp(`^${escaped}$`, "i");
}

export function validateRequirement(
  data: ParsedRequirement | RequirementPayload,
  filename: string,
  component: ManifestComponent,
  mode: "save" | "index",
): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const fileId = filenameToId(filename);
  const metaId = data.metadata.id?.trim();

  const push = (rule: string, message: string, severity: "error" | "warning") => {
    const issue = { rule, message, severity };
    if (severity === "error") errors.push(issue);
    else warnings.push(issue);
  };

  if (!metaId) {
    push("metadata.id", "Metadata ID is required.", mode === "save" ? "error" : "warning");
  } else if (metaId !== fileId) {
    push(
      "id.filename",
      `Metadata ID "${metaId}" does not match filename "${filename}" (expected ID "${fileId}").`,
      mode === "save" ? "error" : "warning",
    );
  }

  if (!data.metadata.priority?.trim()) {
    push("metadata.priority", "Priority is required.", mode === "save" ? "error" : "warning");
  }
  if (!data.metadata.owner?.trim()) {
    push("metadata.owner", "Owner is required.", mode === "save" ? "error" : "warning");
  }
  if (!data.metadata.lastUpdated?.trim()) {
    push(
      "metadata.lastUpdated",
      "Last updated is required.",
      mode === "save" ? "error" : "warning",
    );
  }

  if (mode === "save") {
    if (!data.story.whenI?.trim() && !data.story.iWant?.trim()) {
      push("story", "Story section is missing or empty (WHEN / I WANT).", "error");
    }
    if (!data.description?.trim()) {
      push("description", "Description section is required.", "warning");
    }
  }

  const hasStory =
    data.story.whenI?.trim() ||
    data.story.iWant?.trim() ||
    data.story.soThat?.trim();
  if (mode === "save" && !hasStory) {
    push("story", "Story table must include WHEN, I WANT, or SO THAT.", "error");
  }

  validateSuccessCriteria(data.successCriteria || [], mode, push);

  if (metaId && component.idPattern) {
    const re = idPatternToRegex(component.idPattern);
    if (!re.test(metaId)) {
      push(
        "id.pattern",
        `ID "${metaId}" does not match component pattern "${component.idPattern}".`,
        mode === "save" ? "error" : "warning",
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
