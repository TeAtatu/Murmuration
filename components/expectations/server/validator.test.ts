import { describe, it } from "node:test";
import assert from "node:assert";
import { validateRequirement } from "./validator.js";
import type { ManifestComponent, RequirementPayload } from "./types.js";

const comp: ManifestComponent = {
  id: "expectations",
  label: "Expectations",
  path: "components/expectations/requirements",
  idPattern: "REQ-RQxxxx",
};

const validPayload: RequirementPayload = {
  title: "Test",
  metadata: {
    id: "REQ-RQ0099",
    priority: "Must",
    owner: "Scott",
    lastUpdated: "2026-05-24",
  },
  story: { whenI: "a", iWant: "b", soThat: "c" },
  description: "desc",
  background: "",
  processFlows: "",
  successCriteriaIntro: "",
  successCriteria: [{ n: 1, checked: false, text: "outcome" }],
};

describe("validateRequirement", () => {
  it("REQ-RQ0005 SC-1: ID filename mismatch", () => {
    const r = validateRequirement(
      { ...validPayload, metadata: { ...validPayload.metadata, id: "REQ-RQ0099" } },
      "REQ-RQ0005.md",
      comp,
      "save",
    );
    assert.ok(r.errors.some((e) => e.rule === "id.filename"));
  });

  it("REQ-RQ0005 SC-2: missing story on save", () => {
    const r = validateRequirement(
      {
        ...validPayload,
        story: { whenI: "", iWant: "", soThat: "" },
      },
      "REQ-RQ0099.md",
      comp,
      "save",
    );
    assert.ok(r.errors.some((e) => e.rule === "story"));
  });

  it("REQ-RQ0005 SC-5: valid file passes", () => {
    const r = validateRequirement(
      validPayload,
      "REQ-RQ0099.md",
      comp,
      "save",
    );
    assert.equal(r.valid, true);
    assert.equal(r.errors.length, 0);
  });

  it("REQ-RQ0008 SC-5: rejects save with no success criteria", () => {
    const r = validateRequirement(
      { ...validPayload, successCriteria: [] },
      "REQ-RQ0099.md",
      comp,
      "save",
    );
    assert.ok(r.errors.some((e) => e.rule.startsWith("successCriteria")));
  });
});
