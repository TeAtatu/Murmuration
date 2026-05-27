import { describe, it } from "node:test";
import assert from "node:assert";
import {
  parseSuccessCriteria,
  serializeSuccessCriteria,
  validateSuccessCriteria,
  nextCriterionNumber,
  newCriterion,
} from "./successCriteria.js";
import type { RequirementPayload } from "./types.js";
import { serializeRequirement } from "./serializer.js";
import { parseRequirementMarkdown } from "./parser.js";

const basePayload: RequirementPayload = {
  title: "Success criteria test",
  metadata: {
    id: "REQ-RQ0099",
    priority: "Must",
    owner: "Scott",
    lastUpdated: "2026-05-26",
  },
  story: { whenI: "a", iWant: "b", soThat: "c" },
  description: "desc",
  background: "",
  processFlows: "",
  successCriteriaIntro: "Custom intro for success criteria.",
  successCriteria: [
    { n: 1, checked: false, text: "First outcome" },
    { n: 2, checked: true, text: "Second outcome" },
  ],
};

describe("successCriteria module", () => {
  it("REQ-RQ0008: nextCriterionNumber and newCriterion", () => {
    assert.equal(nextCriterionNumber([{ n: 1, checked: false, text: "a" }]), 2);
    assert.equal(newCriterion([]).n, 1);
  });

  it("REQ-RQ0008 SC-1/2/3: round-trip criteria text and checkbox", () => {
    const block = serializeSuccessCriteria(
      basePayload.successCriteriaIntro,
      basePayload.successCriteria,
    );
    const parsed = parseSuccessCriteria(block);
    assert.equal(parsed.intro, basePayload.successCriteriaIntro);
    assert.deepEqual(parsed.items, basePayload.successCriteria);
  });

  it("REQ-RQ0008 SC-4: removed criterion absent after serialize", () => {
    const block = serializeSuccessCriteria("", [
      { n: 1, checked: false, text: "Only one left" },
    ]);
    assert.ok(!block.includes("[SC-2]"));
  });

  it("REQ-RQ0008 SC-5: validate rejects empty list on save", () => {
    const errors: { rule: string }[] = [];
    validateSuccessCriteria([], "save", (rule) => {
      errors.push({ rule });
    });
    assert.ok(errors.some((e) => e.rule === "successCriteria"));
  });

  it("REQ-RQ0008: full file round-trip via serializer/parser", () => {
    const md = serializeRequirement(basePayload);
    const parsed = parseRequirementMarkdown(md, "REQ-RQ0099.md");
    assert.equal(parsed.successCriteria.length, 2);
    assert.equal(parsed.successCriteria[1].checked, true);
  });
});
