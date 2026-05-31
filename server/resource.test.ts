import { describe, it } from "node:test";
import assert from "node:assert";
import { resolveResource } from "./resource.js";
import type { Card } from "./types.js";

const base: Card = {
  id: "1",
  title: "t",
  description: "",
  status: "Planned",
  role: "",
  taskType: "",
  assignedAgent: "",
  modelType: "",
  resource: "",
  approvalMode: "manual",
  tags: [],
  startDate: "",
  dueDate: "",
  rejectionNotes: "",
  scheduleId: "",
  scheduledFor: "",
  createdAt: "",
  updatedAt: "",
};

describe("resolveResource", () => {
  it("REQ-120003 uses card.resource", () => {
    assert.equal(resolveResource({ ...base, resource: "/tmp/x" }), "/tmp/x");
  });
  it("REQ-120003 parses ## Resource from description", () => {
    assert.equal(
      resolveResource({ ...base, description: "## Resource\n/tmp/work\n" }),
      "/tmp/work",
    );
  });
  it("REQ-120003 returns null when missing", () => {
    assert.equal(resolveResource(base), null);
  });
});
