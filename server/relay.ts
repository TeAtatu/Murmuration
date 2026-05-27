import type { Card } from "./types.js";
import { mapResourceForHost } from "./storage.js";
import type { StorageConfig } from "./types.js";

function relayBase(): string | null {
  const url = process.env.AGENT_RELAY_URL?.trim();
  return url ? url.replace(/\/$/, "") : null;
}

export function isRelayConfigured(): boolean {
  return relayBase() !== null;
}

export async function relayHealth(): Promise<boolean> {
  const base = relayBase();
  if (!base) return false;
  try {
    const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

export function buildAgentPrompt(card: Card): string {
  const parts = [
    `# ${card.title}`,
    card.description,
    card.resource ? `\n## Resource\n${card.resource}` : "",
    card.role ? `\nRole: ${card.role}` : "",
    card.taskType ? `\nTask type: ${card.taskType}` : "",
    card.rejectionNotes
      ? `\n## Previous rejection\n${card.rejectionNotes}`
      : "",
  ];
  return parts.filter(Boolean).join("\n");
}

export async function relayRun(
  card: Card,
  resource: string,
  storage: StorageConfig,
): Promise<void> {
  const base = relayBase();
  if (!base) return;

  const hostResource = mapResourceForHost(resource, storage);

  const res = await fetch(`${base}/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      cardId: card.id,
      resource,
      hostResource,
      agent: card.assignedAgent,
      prompt: buildAgentPrompt(card),
      modelType: card.modelType,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const err = new Error(
      `Agent relay unreachable (${res.status}): ${body || res.statusText}`,
    );
    (err as Error & { code: string }).code = "RELAY_UNREACHABLE";
    throw err;
  }
}

export async function relayStop(cardId: string): Promise<void> {
  const base = relayBase();
  if (!base) return;

  try {
    await fetch(`${base}/stop`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Best-effort; local mock timer may still need clearing
  }
}
