import { describe, it } from "node:test";
import assert from "node:assert";
import { canTransition, allowedTargets } from "./workflow.js";

describe("workflow", () => {
  it("REQ-110004 allows Planned → Stopped (cancel)", () => {
    assert.equal(canTransition("Planned", "Stopped"), true);
  });

  it("REQ-110004 rejects Done → Planned (invalid jump)", () => {
    assert.equal(canTransition("Done", "Planned"), false);
  });

  it("REQ-110004 forward: adjacent column to the right", () => {
    assert.equal(canTransition("Planned", "In Progress"), true);
    assert.equal(canTransition("In Progress", "Propose"), true);
    assert.equal(canTransition("Review", "Approval"), true);
    assert.equal(canTransition("Approval", "Done"), true);
    assert.equal(canTransition("Done", "Stopped"), true);
  });

  it("REQ-110004 backward: adjacent column to the left", () => {
    assert.equal(canTransition("In Progress", "Planned"), true);
    assert.equal(canTransition("Propose", "In Progress"), true);
    assert.equal(canTransition("Review", "Propose"), true);
    assert.equal(canTransition("Approval", "Review"), true);
    assert.equal(canTransition("Done", "Approval"), true);
    assert.equal(canTransition("Stopped", "Done"), true);
  });

  it("rejects skipping columns on the main line", () => {
    assert.equal(canTransition("Planned", "Propose"), false);
    assert.equal(canTransition("Review", "In Progress"), false);
  });

  it("allowedTargets includes forward and back neighbors", () => {
    const targets = allowedTargets("Review");
    assert.ok(targets.includes("Propose"));
    assert.ok(targets.includes("Approval"));
    assert.equal(targets.includes("Planned"), false);
  });
});
