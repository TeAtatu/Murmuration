import path from "node:path";
import type { StorageConfig } from "./types.js";
import { dataDir, repoRoot } from "./paths.js";

export function defaultStorageConfig(): StorageConfig {
  const persistencePath = process.env.DATA_DIR?.trim() || path.join(repoRoot(), "data");
  return {
    persistencePath,
    workspacePath: path.join(persistencePath, "workspace"),
    hostWorkspaceRoot: "",
  };
}

export function normalizeStorageConfig(raw?: Partial<StorageConfig>): StorageConfig {
  const defaults = defaultStorageConfig();
  const persistencePath = raw?.persistencePath?.trim() || defaults.persistencePath;
  const workspacePath = raw?.workspacePath?.trim() || path.join(persistencePath, "workspace");
  return {
    persistencePath,
    workspacePath,
    hostWorkspaceRoot: raw?.hostWorkspaceRoot?.trim() || "",
  };
}

/** Map container workspace paths to host paths for the relay (optional). */
export function mapResourceForHost(resource: string, storage: StorageConfig): string {
  const r = resource.trim();
  if (!r || /^https?:\/\//i.test(r)) return r;

  const hostRoot = storage.hostWorkspaceRoot?.trim();
  const workspace = storage.workspacePath?.replace(/\/$/, "") || "";
  if (hostRoot && workspace && (r === workspace || r.startsWith(`${workspace}/`))) {
    const host = hostRoot.replace(/\/$/, "");
    return r.replace(workspace, host);
  }
  return r;
}

export function activeStoragePaths(storage: StorageConfig) {
  const root = dataDir();
  return {
    activeDataDir: root,
    dbPath: process.env.DB_PATH || path.join(root, "murmuration.sqlite"),
    settingsPath: path.join(root, "settings.json"),
    logsDir: process.env.LOGS_DIR || path.join(root, "logs"),
    configured: storage,
    persistenceMatchesRuntime:
      path.resolve(storage.persistencePath) === path.resolve(root),
  };
}

export function validateStoragePaths(storage: StorageConfig): string | null {
  for (const label of ["persistencePath", "workspacePath"] as const) {
    const p = storage[label];
    if (!p?.trim()) return `${label} is required`;
    if (!path.isAbsolute(p)) return `${label} must be an absolute path`;
    if (p.includes("..")) return `${label} must not contain ..`;
  }
  const host = storage.hostWorkspaceRoot?.trim();
  if (host && !path.isAbsolute(host)) {
    return "hostWorkspaceRoot must be an absolute path when set";
  }
  return null;
}
