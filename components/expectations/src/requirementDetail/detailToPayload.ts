import type { RequirementDetail } from "../api";
import type { RequirementPayload } from "../types";

export function detailToPayload(d: RequirementDetail): RequirementPayload {
  return {
    title: d.title,
    metadata: { ...d.metadata },
    story: { ...d.story },
    description: d.description,
    background: d.background,
    processFlows: d.processFlows,
    successCriteriaIntro: d.successCriteriaIntro,
    successCriteria: d.successCriteria.map((s) => ({ ...s })),
  };
}
