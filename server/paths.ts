import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import type { StorageConfig } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function repoRoot(): string {
  return path.resolve(__dirname, "..");
}

/** Active persistence root (env DATA_DIR at container boot, else ./data in dev). */
export function dataDir(): string {
  const dir = process.env.DATA_DIR?.trim() || path.join(repoRoot(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, "logs"), { recursive: true });
  return dir;
}

export function ensureDataLayout(storage: StorageConfig): void {
  fs.mkdirSync(storage.workspacePath, { recursive: true });
}

export function dbPath(): string {
  return process.env.DB_PATH || path.join(dataDir(), "murmuration.sqlite");
}

export function settingsPath(): string {
  return path.join(dataDir(), "settings.json");
}

export function cardLogPath(cardId: string): string {
  return path.join(dataDir(), "logs", `${cardId}.log`);
}
