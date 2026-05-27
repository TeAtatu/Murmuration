export const CARD_STATUSES = [
  "Planned",
  "In Progress",
  "Propose",
  "Review",
  "Approval",
  "Done",
  "Stopped",
] as const;

export type CardStatus = (typeof CARD_STATUSES)[number];

export interface Card {
  id: string;
  title: string;
  description: string;
  status: CardStatus;
  role: string;
  taskType: string;
  assignedAgent: string;
  modelType: "Thinking" | "Standard" | "";
  resource: string;
  approvalMode: "manual" | "auto";
  tags: string[];
  startDate: string;
  dueDate: string;
  rejectionNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CardEvent {
  id: string;
  cardId: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface TaskTypeConfig {
  id: string;
  name: string;
  modelType: "Thinking" | "Standard";
  autoApprove: boolean;
}

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
}

export interface ResourceConfig {
  id: string;
  name: string;
  path: string;
  details: string;
}

export interface RoleConfig {
  id: string;
  name: string;
  /** OpenClaw agent id; references `agents[].id` */
  agentId: string;
  /** Resolved agent name for relay (denormalized on save) */
  agent: string;
  taskTypes: TaskTypeConfig[];
}

/** Paths for replaceable container data and optional host relay mapping. */
export interface StorageConfig {
  /** SQLite, settings.json, logs — mount this path when replacing the container. */
  persistencePath: string;
  /** Project files agents use; keep under persistencePath (e.g. /data/workspace). */
  workspacePath: string;
  /** Optional host directory matching workspacePath when OpenClaw runs via relay. */
  hostWorkspaceRoot: string;
}

export interface Settings {
  version: number;
  storage: StorageConfig;
  agents: AgentConfig[];
  resources: ResourceConfig[];
  roles: RoleConfig[];
  autoAssign: boolean;
  defaults: { modelType: "Thinking" | "Standard" };
}
