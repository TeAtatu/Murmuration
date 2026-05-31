import { describe, it } from "node:test";
import assert from "node:assert";
import { v4 as uuidv4 } from "uuid";
import { insertCard } from "./db.js";
import { handleWake } from "./wake.js";
import type { Card } from "./types.js";

function testCard(overrides: Partial<Card> = {}): Card {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    title: "Test",
    description: "",
    status: "In Progress",
    role: "",
    taskType: "",
    assignedAgent: "openclaw-dev",
    modelType: "",
    resource: "/tmp",
    approvalMode: "manual",
    tags: [],
    startDate: "",
    dueDate: "",
    rejectionNotes: "",
    scheduleId: "",
    scheduledFor: "",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("wake handler", () => {
  it("card.propose moves In Progress to Approval", () => {
    const card = testCard();
    insertCard(card);
    const result = handleWake({
      event: "card.propose",
      cardId: card.id,
      summary: "Done",
    });
    assert.equal(result.ok, true);
    assert.equal(result.card?.status, "Approval");
  });

  it("rejects missing cardId", () => {
    const result = handleWake({ event: "card.propose", cardId: "" });
    assert.equal(result.ok, false);
  });
});
