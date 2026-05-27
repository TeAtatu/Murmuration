/**
 * Notify Murmuration of agent progress or completion.
 * Copy to: <agentDir>/hooks/murmuration-notify.mjs
 *
 * Env:
 *   MURMURATION_API_URL  default http://localhost:8787/api
 *   MURMURATION_AGENT_NAME  OpenClaw agent id registered in Murmuration settings
 */

const DEFAULT_API = "http://localhost:8787/api";

/**
 * @param {{
 *   event: string;
 *   cardId: string;
 *   summary?: string;
 *   title?: string;
 *   status?: string;
 *   exitCode?: number;
 * }} payload
 */
export async function notifyMurmuration(payload) {
  const base = (process.env.MURMURATION_API_URL || DEFAULT_API).replace(/\/$/, "");
  const agent = process.env.MURMURATION_AGENT_NAME || process.env.OPENCLAW_AGENT_ID || "";
  const body = {
    ...payload,
    agent: payload.agent ?? agent,
    at: new Date().toISOString(),
  };
  if (!body.cardId) {
    throw new Error("notifyMurmuration: cardId is required");
  }
  const res = await fetch(`${base}/wake`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(
      `Murmuration wake failed ${res.status}: ${data.error || text}`,
    );
  }
  return data;
}

// CLI: node murmuration-notify.mjs card.propose <cardId> "summary"
import { pathToFileURL } from "node:url";
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , event, cardId, ...rest] = process.argv;
  const summary = rest.join(" ") || undefined;
  notifyMurmuration({ event, cardId, summary })
    .then((r) => {
      console.log(JSON.stringify(r, null, 2));
    })
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
