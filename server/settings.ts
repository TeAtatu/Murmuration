import fs from "node:fs";
import type {
  Settings,
  RoleConfig,
  AgentConfig,
  ResourceConfig,
  StorageConfig,
} from "./types.js";
import { getSettingsJson, saveSettingsJson } from "./db.js";
import { ensureDataLayout, settingsPath } from "./paths.js";
import {
  defaultStorageConfig,
  normalizeStorageConfig,
  validateStoragePaths,
} from "./storage.js";

export function slugId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function resolveAgentName(settings: Settings, role: RoleConfig): string {
  const byId = settings.agents.find((a) => a.id === role.agentId);
  if (byId) return byId.name;
  if (role.agent?.trim()) return role.agent.trim();
  const byName = settings.agents.find((a) => a.name === role.agentId);
  return byName?.name || "";
}

export function defaultSettings(): Settings {
  const agents: AgentConfig[] = [
    { id: "openclaw-dev", name: "openclaw-dev", description: "Developer / code tasks" },
    { id: "openclaw-trainer", name: "openclaw-trainer", description: "Training runs" },
    { id: "openclaw-writer", name: "openclaw-writer", description: "Content and writing" },
  ];
  const storage = defaultStorageConfig();
  const resources: ResourceConfig[] = [
    {
      id: "murmuration-workspace",
      name: "Murmuration workspace",
      path: `${storage.workspacePath}/murmuration`,
      details: "In-container project root (bind host dir via Storage settings if using relay)",
    },
  ];
  const roles: RoleConfig[] = [
    {
      id: "developer",
      name: "Developer",
      agentId: "openclaw-dev",
      agent: "openclaw-dev",
      taskTypes: [
        {
          id: "code-development",
          name: "Code Development",
          modelType: "Thinking",
          autoApprove: false,
        },
        {
          id: "testing",
          name: "Testing",
          modelType: "Thinking",
          autoApprove: false,
        },
      ],
    },
    {
      id: "trainer",
      name: "Trainer",
      agentId: "openclaw-trainer",
      agent: "openclaw-trainer",
      taskTypes: [
        {
          id: "training-run",
          name: "Training Run",
          modelType: "Standard",
          autoApprove: false,
        },
      ],
    },
    {
      id: "writer",
      name: "Writer",
      agentId: "openclaw-writer",
      agent: "openclaw-writer",
      taskTypes: [
        {
          id: "social-media",
          name: "Social Media Post",
          modelType: "Standard",
          autoApprove: true,
        },
        {
          id: "long-form",
          name: "Long-form Content",
          modelType: "Thinking",
          autoApprove: false,
        },
      ],
    },
  ];
  return {
    version: 2,
    storage,
    agents,
    resources,
    roles,
    autoAssign: true,
    defaults: { modelType: "Standard" },
  };
}

function migrateFromV1(raw: Record<string, unknown>): Settings {
  const roles = (raw.roles as RoleConfig[]) || [];
  const agentNames = new Set<string>();
  for (const r of roles) {
    const a = (r as RoleConfig).agent?.trim();
    if (a) agentNames.add(a);
  }
  const agents: AgentConfig[] = [...agentNames].map((name) => ({
    id: slugId(name) || name,
    name,
    description: "",
  }));
  if (agents.length === 0) {
    agents.push({ id: "default-agent", name: "default-agent", description: "" });
  }
  const migratedRoles = roles.map((r) => {
    const role = r as RoleConfig & { agentId?: string };
    const agentId =
      role.agentId ||
      agents.find((a) => a.name === role.agent)?.id ||
      agents[0].id;
    const agentName = agents.find((a) => a.id === agentId)?.name || role.agent || "";
    return { ...role, agentId, agent: agentName };
  });
  return normalizeSettings({
    version: 2,
    storage: normalizeStorageConfig(raw.storage as Partial<StorageConfig> | undefined),
    agents,
    resources: (raw.resources as ResourceConfig[]) || [],
    roles: migratedRoles,
    autoAssign: Boolean(raw.autoAssign),
    defaults: (raw.defaults as Settings["defaults"]) || { modelType: "Standard" },
  });
}

export function normalizeSettings(s: Settings): Settings {
  if (!s.agents || !Array.isArray(s.agents)) {
    return migrateFromV1(s as unknown as Record<string, unknown>);
  }

  const agents = s.agents.map((a) => ({
    id: a.id || slugId(a.name) || `agent-${Date.now()}`,
    name: a.name?.trim() || a.id,
    description: a.description || "",
  }));

  const resources = (s.resources || []).map((r) => ({
    id: r.id || slugId(r.name) || `resource-${Date.now()}`,
    name: r.name?.trim() || "Resource",
    path: r.path?.trim() || "",
    details: r.details || "",
  }));

  const roles = (s.roles || []).map((role) => {
    const agentId = role.agentId || agents.find((a) => a.name === role.agent)?.id || "";
    const agent = agents.find((a) => a.id === agentId)?.name || role.agent || "";
    return {
      id: role.id || slugId(role.name),
      name: role.name,
      agentId,
      agent,
      taskTypes: role.taskTypes || [],
    };
  });

  return {
    version: 2,
    storage: normalizeStorageConfig(s.storage),
    agents,
    resources,
    roles,
    autoAssign: Boolean(s.autoAssign),
    defaults: s.defaults || { modelType: "Standard" },
  };
}

export function loadSettings(): Settings {
  const fromDb = getSettingsJson();
  if (fromDb) {
    try {
      const s = normalizeSettings(JSON.parse(fromDb));
      ensureDataLayout(s.storage);
      return s;
    } catch {
      /* fall through */
    }
  }
  const file = settingsPath();
  if (fs.existsSync(file)) {
    try {
      const s = normalizeSettings(JSON.parse(fs.readFileSync(file, "utf-8")));
      ensureDataLayout(s.storage);
      persistSettings(s);
      return s;
    } catch {
      /* fall through */
    }
  }
  const defaults = defaultSettings();
  ensureDataLayout(defaults.storage);
  persistSettings(defaults);
  return defaults;
}

export function persistSettings(settings: Settings): void {
  const normalized = normalizeSettings(settings);
  ensureDataLayout(normalized.storage);
  const json = JSON.stringify(normalized, null, 2);
  saveSettingsJson(json);
  fs.writeFileSync(settingsPath(), json);
}

export function validateSettings(
  body: unknown,
): { ok: true; settings: Settings } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Body must be an object" };
  }
  const s = normalizeSettings(body as Settings);
  const storageErr = validateStoragePaths(s.storage);
  if (storageErr) {
    return { ok: false, error: storageErr };
  }
  if (!Array.isArray(s.agents) || s.agents.length === 0) {
    return { ok: false, error: "At least one agent is required" };
  }
  if (!Array.isArray(s.roles) || s.roles.length === 0) {
    return { ok: false, error: "roles[] is required and must not be empty" };
  }
  const agentIds = new Set(s.agents.map((a) => a.id));
  for (const agent of s.agents) {
    if (!agent.id || !agent.name?.trim()) {
      return { ok: false, error: "Each agent needs id and name" };
    }
  }
  for (const res of s.resources) {
    if (!res.name?.trim() || !res.path?.trim()) {
      return { ok: false, error: `Resource "${res.name || res.id}" needs name and path` };
    }
  }
  for (const role of s.roles) {
    if (!role.id || !role.name) {
      return { ok: false, error: "Each role needs id and name" };
    }
    if (!role.agentId?.trim() || !agentIds.has(role.agentId)) {
      return {
        ok: false,
        error: `Role "${role.name}" must be assigned to a valid agent`,
      };
    }
    for (const tt of role.taskTypes || []) {
      if (tt.modelType !== "Thinking" && tt.modelType !== "Standard") {
        return { ok: false, error: `Invalid modelType for ${tt.name}` };
      }
    }
  }
  return { ok: true, settings: s };
}

export function findTaskType(
  settings: Settings,
  roleId: string,
  taskTypeId: string,
) {
  const role = settings.roles.find((r) => r.id === roleId || r.name === roleId);
  return role?.taskTypes.find((t) => t.id === taskTypeId || t.name === taskTypeId);
}

export function applyRouting(card: import("./types.js").Card, settings: Settings): void {
  if (!card.role) return;
  const role = settings.roles.find((r) => r.id === card.role || r.name === card.role);
  if (!role) return;
  if (settings.autoAssign) {
    card.assignedAgent = resolveAgentName(settings, role);
  }
  const tt = role.taskTypes.find(
    (t) => t.id === card.taskType || t.name === card.taskType,
  );
  if (tt) {
    card.modelType = tt.modelType;
    card.approvalMode = tt.autoApprove ? "auto" : "manual";
  }
}

export function resourceLabel(settings: Settings, path: string): string {
  if (!path?.trim()) return "";
  const r = settings.resources.find((x) => x.path === path);
  return r ? r.name : path;
}
