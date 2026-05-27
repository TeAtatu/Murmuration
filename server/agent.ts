import fs from "node:fs";
import { v4 as uuidv4 } from "uuid";
import type { Card } from "./types.js";
import { cardLogPath } from "./paths.js";
import { addEvent, getCard, updateCard } from "./db.js";
import { transitionCard } from "./workflow.js";
import { loadSettings, applyRouting } from "./settings.js";
import { resolveResource } from "./resource.js";
import { isRelayConfigured, relayRun, relayStop } from "./relay.js";

const running = new Map<string, NodeJS.Timeout>();

export function appendLog(cardId: string, line: string): void {
  const p = cardLogPath(cardId);
  fs.appendFileSync(p, line + "\n");
}

export function readLog(cardId: string, lines = 200): string {
  const p = cardLogPath(cardId);
  if (!fs.existsSync(p)) return "";
  const content = fs.readFileSync(p, "utf-8");
  return content.split("\n").slice(-lines).join("\n");
}

export async function startAgent(card: Card): Promise<Card> {
  const resource = resolveResource(card);
  if (!resource) {
    const err = new Error("Resource is required before running agent");
    (err as Error & { code: string }).code = "RESOURCE_REQUIRED";
    throw err;
  }
  const settings = loadSettings();
  applyRouting(card, settings);
  transitionCard(card, "In Progress", "agent_start", { resource, agent: card.assignedAgent });
  fs.writeFileSync(cardLogPath(card.id), `[${new Date().toISOString()}] Agent started on ${resource}\n`);

  if (isRelayConfigured()) {
    await relayRun(card, resource, settings.storage);
    return card;
  }

  let n = 0;
  if (running.has(card.id)) clearInterval(running.get(card.id));
  const timer = setInterval(() => {
    n += 1;
    appendLog(card.id, `[${new Date().toISOString()}] Working... step ${n}`);
    if (n >= 3) {
      clearInterval(timer);
      running.delete(card.id);
      const c = getCard(card.id);
      if (c && c.status === "In Progress") {
        appendLog(card.id, `[${new Date().toISOString()}] Proposal ready`);
        if (c.approvalMode === "auto") {
          transitionCard(c, "Done", "auto_approve");
        } else {
          transitionCard(c, "Propose");
          transitionCard(c, "Review");
          transitionCard(c, "Approval");
        }
      }
    }
  }, 1500);
  running.set(card.id, timer);
  return card;
}

export async function stopAgent(cardId: string): Promise<Card | null> {
  await relayStop(cardId);
  const timer = running.get(cardId);
  if (timer) {
    clearInterval(timer);
    running.delete(cardId);
  }
  const card = getCard(cardId);
  if (!card) return null;
  if (card.status === "In Progress") {
    transitionCard(card, "Stopped", "agent_stop");
    appendLog(cardId, `[${new Date().toISOString()}] Agent stopped`);
  }
  return card;
}

export function approveCard(cardId: string): Card | null {
  const card = getCard(cardId);
  if (!card) return null;
  if (card.status === "Approval" || card.status === "Review") {
    transitionCard(card, "Done", "approve");
  }
  return card;
}

export function rejectCard(cardId: string, notes: string): Card | null {
  const card = getCard(cardId);
  if (!card) return null;
  if (!notes?.trim()) {
    throw new Error("Rejection notes are required");
  }
  card.rejectionNotes = notes.trim();
  card.updatedAt = new Date().toISOString();
  updateCard(card);
  if (card.status === "Approval" || card.status === "Review") {
    transitionCard(card, "In Progress", "reject", { notes: card.rejectionNotes });
  }
  return card;
}
