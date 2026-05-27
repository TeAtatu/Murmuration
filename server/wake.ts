import { v4 as uuidv4 } from "uuid";
import type { Card } from "./types.js";
import { getCard, addEvent } from "./db.js";
import { transitionCard } from "./workflow.js";
import { appendLog } from "./agent.js";

export interface WakePayload {
  event: string;
  cardId: string;
  agent?: string;
  title?: string;
  summary?: string;
  status?: string;
  exitCode?: number;
  at?: string;
}

export function handleWake(payload: WakePayload): {
  ok: boolean;
  card?: Card;
  error?: string;
} {
  if (!payload?.cardId || !payload?.event) {
    return { ok: false, error: "cardId and event are required" };
  }

  const card = getCard(payload.cardId);
  if (!card) {
    return { ok: false, error: "Card not found" };
  }

  addEvent({
    id: uuidv4(),
    cardId: card.id,
    type: "wake",
    payload: { ...payload },
    createdAt: new Date().toISOString(),
  });

  if (payload.summary?.trim()) {
    appendLog(card.id, `[${new Date().toISOString()}] ${payload.summary.trim()}`);
  }

  switch (payload.event) {
    case "card.propose":
      return handlePropose(card);
    case "card.failed":
      if (card.status === "In Progress") {
        transitionCard(card, "Stopped", "agent_failed", {
          exitCode: payload.exitCode,
          agent: payload.agent,
        });
      }
      return { ok: true, card };
    case "card.progress":
      return { ok: true, card };
    case "card.done":
      if (card.status === "Approval" || card.status === "Review") {
        transitionCard(card, "Done", "agent_done");
      }
      return { ok: true, card };
    default:
      return { ok: true, card };
  }
}

function handlePropose(card: Card): { ok: boolean; card: Card } {
  if (card.status !== "In Progress") {
    return { ok: true, card };
  }

  appendLog(card.id, `[${new Date().toISOString()}] Proposal ready`);

  if (card.approvalMode === "auto") {
    transitionCard(card, "Done", "auto_approve");
  } else {
    transitionCard(card, "Propose", "agent_propose");
    transitionCard(card, "Review", "review_pass");
    transitionCard(card, "Approval", "needs_human");
  }

  return { ok: true, card: getCard(card.id) || card };
}
