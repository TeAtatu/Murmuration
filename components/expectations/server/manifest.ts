import fs from "node:fs";
import type { ProjectManifest } from "./types.js";
import { getManifestPath } from "./repoRoot.js";

export function loadManifest():
  | { ok: true; manifest: ProjectManifest; path: string }
  | { ok: false; error: string; path: string } {
  const manifestPath = getManifestPath();
  if (!fs.existsSync(manifestPath)) {
    return {
      ok: false,
      error: `Manifest not found at ${manifestPath}. Set EXPECTATIONS_MANIFEST or add murmuration.manifest.json.`,
      path: manifestPath,
    };
  }
  try {
    const raw = fs.readFileSync(manifestPath, "utf-8");
    const manifest = JSON.parse(raw) as ProjectManifest;
    if (!manifest.projectName || !Array.isArray(manifest.components)) {
      return {
        ok: false,
        error: "Invalid manifest: projectName and components[] are required.",
        path: manifestPath,
      };
    }
    return { ok: true, manifest, path: manifestPath };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      error: `Invalid manifest JSON: ${msg}`,
      path: manifestPath,
    };
  }
}
