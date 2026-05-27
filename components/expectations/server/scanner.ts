import fs from "node:fs";
import path from "node:path";
import type { ManifestComponent, ProjectManifest, RequirementListItem } from "./types.js";
import { resolveRepoPath } from "./repoRoot.js";
import { parseRequirementMarkdown, filenameToId } from "./parser.js";
import { validateRequirement } from "./validator.js";
import { logger } from "./logger.js";

const REQ_FILE_RE = /^REQ-.+\.md$/i;

export function nextRequirementId(
  component: ManifestComponent,
): string {
  const dir = resolveRepoPath(component.path);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const files = fs.readdirSync(dir).filter((f) => REQ_FILE_RE.test(f));
  const pattern = component.idPattern;
  const prefix = pattern.replace(/x+$/i, "");
  let max = 0;
  for (const f of files) {
    const id = filenameToId(f);
    if (!id.toUpperCase().startsWith(prefix.toUpperCase())) continue;
    const numPart = id.slice(prefix.length);
    const n = parseInt(numPart, 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  const nextNum = String(max + 1).padStart(4, "0");
  return `${prefix}${nextNum}`;
}

export function scanRequirements(
  manifest: ProjectManifest,
  filters?: {
    componentId?: string;
    priority?: string;
    q?: string;
  },
): RequirementListItem[] {
  const items: RequirementListItem[] = [];
  const q = filters?.q?.toLowerCase().trim();

  for (const comp of manifest.components) {
    if (filters?.componentId && comp.id !== filters.componentId) continue;

    const dir = resolveRepoPath(comp.path);
    if (!fs.existsSync(dir)) continue;

    const files = fs.readdirSync(dir).filter((f) => REQ_FILE_RE.test(f));
    for (const filename of files.sort()) {
      const fullPath = path.join(dir, filename);
      const relativePath = path.join(comp.path, filename);
      let raw: string;
      let parsed: ReturnType<typeof parseRequirementMarkdown>;
      try {
        raw = fs.readFileSync(fullPath, "utf-8");
        parsed = parseRequirementMarkdown(raw, filename);
      } catch (err) {
        const nodeErr = err as NodeJS.ErrnoException;
        logger.warn("Skipping requirement file after read/parse failure", {
          operation: "scan",
          filePath: relativePath,
          errno: nodeErr.code,
        }, err);
        continue;
      }
      const validation = validateRequirement(parsed, filename, comp, "index");

      if (filters?.priority) {
        const p = parsed.metadata.priority?.toLowerCase();
        if (p !== filters.priority.toLowerCase()) continue;
      }

      if (q) {
        const haystack = [
          parsed.metadata.id,
          parsed.title,
          parsed.description,
          parsed.metadata.owner,
          ...parsed.successCriteria.map((s) => s.text),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      items.push({
        componentId: comp.id,
        componentLabel: comp.label,
        filename,
        relativePath,
        title: parsed.title,
        metadata: parsed.metadata,
        warnings: validation.warnings,
      });
    }
  }

  return items;
}

export function getComponent(
  manifest: ProjectManifest,
  componentId: string,
): ManifestComponent | undefined {
  return manifest.components.find((c) => c.id === componentId);
}
