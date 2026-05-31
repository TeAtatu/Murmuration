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
  /** Id of the schedule that generated this card; empty for one-off cards. */
  scheduleId: string;
  /** ISO datetime of the scheduled occurrence this card instance represents. */
  scheduledFor: string;
  createdAt: string;
  updatedAt: string;
}

export type RecurrenceMode = "once" | "recurring";

/**
 * A schedule is a reusable card template plus a recurrence rule. The scheduler
 * materializes Planned cards (instances) from it at each occurrence.
 */
export interface Schedule {
  id: string;
  title: string;
  description: string;
  role: string;
  taskType: string;
  resource: string;
  tags: string[];
  recurrence: RecurrenceMode;
  /** 5-field cron expression; used when recurrence === "recurring". */
  cron: string;
  /** IANA timezone the cron wall clock is evaluated in (default "UTC"). */
  timezone: string;
  /** ISO datetime. For "once" this is the single fire time; for "recurring" the earliest occurrence. */
  startDate: string;
  /** ISO datetime. Optional upper bound; no occurrences after this. */
  endDate: string;
  enabled: boolean;
  /** When true, materialized cards are auto-run immediately; otherwise they land in Planned. */
  autoRun: boolean;
  /** ISO datetime the scheduler last materialized an occurrence for this schedule. */
  lastRunAt: string;
  /** Cached ISO datetime of the next occurrence (informational; recomputed on read). */
  nextRunAt: string;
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
