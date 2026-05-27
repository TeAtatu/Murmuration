/**
 * Optional idle poller — prints card ids assigned to this agent in Planned status.
 * Usage: MURMURATION_AGENT_NAME=openclaw-dev node murmuration-poll-planned.mjs
 */

const base = (process.env.MURMURATION_API_URL || "http://localhost:8787/api").replace(
  /\/$/,
  "",
);
const agent = process.env.MURMURATION_AGENT_NAME || "";

const res = await fetch(`${base}/cards?status=Planned`);
if (!res.ok) {
  console.error(`HTTP ${res.status}`);
  process.exit(1);
}
const cards = await res.json();
const mine = cards.filter(
  (c) => !agent || !c.assignedAgent || c.assignedAgent === agent,
);
for (const c of mine) {
  console.log(`${c.id}\t${c.title}\t${c.resource || "(no resource)"}`);
}
