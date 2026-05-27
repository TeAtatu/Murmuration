import type { Card } from "./types.js";

export function resolveResource(card: Card): string | null {
  if (card.resource?.trim()) return card.resource.trim();
  const m = card.description.match(/^## Resource\s*\n+([\s\S]*?)(?=\n## |\n*$)/im);
  if (m) {
    const body = m[1].trim();
    if (body) return body;
  }
  return null;
}
