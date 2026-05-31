export type CardStatus =
  | "Planned"
  | "In Progress"
  | "Propose"
  | "Review"
  | "Approval"
  | "Done"
  | "Stopped";

export interface Card {
  id: string;
  title: string;
  description: string;
  status: CardStatus;
  role: string;
  taskType: string;
  assignedAgent: string;
  modelType: string;
  resource: string;
  approvalMode: "manual" | "auto";
  tags: string[];
  startDate: string;
  dueDate: string;
  rejectionNotes: string;
  scheduleId: string;
  scheduledFor: string;
  createdAt: string;
  updatedAt: string;
}

export type RecurrenceMode = "once" | "recurring";

export interface Schedule {
  id: string;
  title: string;
  description: string;
  role: string;
  taskType: string;
  resource: string;
  tags: string[];
  recurrence: RecurrenceMode;
  cron: string;
  timezone: string;
  startDate: string;
  endDate: string;
  enabled: boolean;
  autoRun: boolean;
  lastRunAt: string;
  nextRunAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Occurrence {
  at: string;
  instanceId: string | null;
}

export interface OccurrencesResponse {
  scheduleId: string;
  timezone: string;
  horizon: string;
  occurrences: Occurrence[];
}

export interface AgendaOccurrence {
  scheduleId: string;
  title: string;
  role: string;
  resource: string;
  recurrence: RecurrenceMode;
  timezone: string;
  at: string;
  instanceId: string | null;
}

export interface AgendaResponse {
  horizon: string;
  occurrences: AgendaOccurrence[];
}

export interface CardEvent {
  id: string;
  cardId: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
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

export interface TaskTypeConfig {
  id: string;
  name: string;
  modelType: "Thinking" | "Standard";
  autoApprove: boolean;
}

export interface RoleConfig {
  id: string;
  name: string;
  agentId: string;
  agent: string;
  taskTypes: TaskTypeConfig[];
}

export interface StorageConfig {
  persistencePath: string;
  workspacePath: string;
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

export const STATUSES: CardStatus[] = [
  "Planned",
  "In Progress",
  "Propose",
  "Review",
  "Approval",
  "Done",
  "Stopped",
];

export function resourceLabel(settings: Settings, path: string): string {
  if (!path?.trim()) return "";
  const r = settings.resources.find((x) => x.path === path);
  return r ? (r.details ? `${r.name} — ${r.details}` : r.name) : path;
}
