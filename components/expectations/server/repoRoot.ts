import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function getRepoRoot(): string {
  if (process.env.EXPECTATIONS_REPO_ROOT) {
    return path.resolve(process.env.EXPECTATIONS_REPO_ROOT);
  }
  // server/ -> expectations/ -> components/ -> repo root
  return path.resolve(__dirname, "..", "..", "..");
}

export function resolveRepoPath(...segments: string[]): string {
  return path.join(getRepoRoot(), ...segments);
}

export function getManifestPath(): string {
  if (process.env.EXPECTATIONS_MANIFEST) {
    return path.resolve(process.env.EXPECTATIONS_MANIFEST);
  }
  return resolveRepoPath(
    "components",
    "expectations",
    "murmuration.manifest.json",
  );
}

export function fileExists(p: string): boolean {
  try {
    fs.accessSync(p, fs.constants.R_OK);
    return true;
  } catch {
    return false;
  }
}
