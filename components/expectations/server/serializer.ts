import type { RequirementPayload } from "./types.js";
import {
  SC_TEXT_PLACEHOLDER,
  serializeSuccessCriteria,
} from "./successCriteria.js";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function serializeRequirement(
  data: RequirementPayload,
  options?: { updateLastUpdated?: boolean },
): string {
  const lastUpdated =
    options?.updateLastUpdated !== false
      ? todayIso()
      : data.metadata.lastUpdated || todayIso();

  const scBlock = serializeSuccessCriteria(
    data.successCriteriaIntro,
    data.successCriteria,
  );

  return `# Requirement: ${data.title}

| Field | Value |
| --- | --- |
| **ID** | \`${data.metadata.id}\` |
| **Priority** | \`${data.metadata.priority}\` |
| **Owner** | ${data.metadata.owner} |
| **Last updated** | ${lastUpdated} |

## Story

| **WHEN:** | ${data.story.whenI} |
| **I WANT:** | ${data.story.iWant} |
| **SO THAT:** | ${data.story.soThat} |

## Description

${data.description}

## Background

${data.background}

## Process flows

${data.processFlows}

## Success criteria

${scBlock}
`;
}

export function newRequirementPayload(
  id: string,
  owner = "Scott",
): import("./types.js").RequirementPayload {
  return {
    title: "New requirement",
    metadata: {
      id,
      priority: "Must",
      owner,
      lastUpdated: new Date().toISOString().slice(0, 10),
    },
    story: { whenI: "", iWant: "", soThat: "" },
    description: "",
    background: "",
    processFlows: "",
    successCriteriaIntro: "",
    successCriteria: [
      {
        n: 1,
        checked: false,
        text: SC_TEXT_PLACEHOLDER,
      },
    ],
  };
}
