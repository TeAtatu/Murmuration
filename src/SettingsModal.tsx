import { useState } from "react";
import type { AgentConfig, ResourceConfig, Settings } from "./types";
import { api } from "./api";

type Props = {
  settings: Settings;
  onClose: () => void;
  onSaved: (s: Settings) => void;
};

type Tab = "storage" | "agents" | "roles" | "resources";

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function SectionHeader({
  title,
  onRemove,
  removeLabel = "Remove",
}: {
  title: string;
  onRemove: () => void;
  removeLabel?: string;
}) {
  return (
    <div className="form-section-header">
      <h3>{title}</h3>
      <button type="button" onClick={onRemove}>
        {removeLabel}
      </button>
    </div>
  );
}

export function SettingsModal({ settings, onClose, onSaved }: Props) {
  const [draft, setDraft] = useState<Settings>(JSON.parse(JSON.stringify(settings)));
  const [tab, setTab] = useState<Tab>("storage");
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      const s = await api.saveSettings(draft);
      onSaved(s);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const updateAgents = (agents: AgentConfig[]) => setDraft({ ...draft, agents });
  const updateResources = (resources: ResourceConfig[]) => setDraft({ ...draft, resources });
  const updateRoles = (roles: Settings["roles"]) => setDraft({ ...draft, roles });

  const addAgent = () => {
    const name = "new-agent";
    updateAgents([
      ...draft.agents,
      { id: slug(name) || `agent-${Date.now()}`, name, description: "" },
    ]);
  };

  const removeAgent = (index: number) => {
    const agent = draft.agents[index];
    const used = draft.roles.some((r) => r.agentId === agent.id);
    if (used) {
      setError(`Cannot remove agent "${agent.name}" — it is assigned to a role.`);
      return;
    }
    setError(null);
    updateAgents(draft.agents.filter((_, i) => i !== index));
  };

  const addResource = () => {
    updateResources([
      ...draft.resources,
      {
        id: `resource-${Date.now()}`,
        name: "New resource",
        path: "",
        details: "",
      },
    ]);
  };

  const removeResource = (index: number) => {
    updateResources(draft.resources.filter((_, i) => i !== index));
  };

  const addRole = () => {
    const name = "New role";
    const defaultAgentId = draft.agents[0]?.id || "";
    updateRoles([
      ...draft.roles,
      {
        id: slug(name) || `role-${Date.now()}`,
        name,
        agentId: defaultAgentId,
        agent: draft.agents.find((a) => a.id === defaultAgentId)?.name || "",
        taskTypes: [],
      },
    ]);
  };

  const removeRole = (ri: number) => {
    updateRoles(draft.roles.filter((_, i) => i !== ri));
  };

  const addTaskType = (ri: number) => {
    const roles = [...draft.roles];
    const role = roles[ri];
    const name = "New task";
    roles[ri] = {
      ...role,
      taskTypes: [
        ...role.taskTypes,
        {
          id: slug(name) || `task-${Date.now()}`,
          name,
          modelType: "Standard",
          autoApprove: false,
        },
      ],
    };
    updateRoles(roles);
  };

  const removeTaskType = (ri: number, ti: number) => {
    const roles = [...draft.roles];
    roles[ri] = {
      ...roles[ri],
      taskTypes: roles[ri].taskTypes.filter((_, i) => i !== ti),
    };
    updateRoles(roles);
  };

  const setRoleAgent = (ri: number, agentId: string) => {
    const roles = [...draft.roles];
    const agent = draft.agents.find((a) => a.id === agentId);
    roles[ri] = {
      ...roles[ri],
      agentId,
      agent: agent?.name || "",
    };
    updateRoles(roles);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal settings-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Configuration</h2>
        {error && <div className="error-banner">{error}</div>}

        <div className="settings-tabs" role="tablist">
          {(
            [
              ["storage", "Storage"],
              ["agents", "Agents"],
              ["roles", "Roles & tasks"],
              ["resources", "Resources"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? "active" : ""}
              onClick={() => {
                setTab(id);
                setError(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="form-grid settings-tab-panel">
          {tab === "storage" && (
            <>
              <p className="form-hint">
                All app data lives under <strong>persistence path</strong> (SQLite, settings,
                logs). Mount only this directory when replacing the container. Resource paths
                should sit under <strong>workspace path</strong> inside the container.
              </p>
              <label>
                Persistence path (replaceable volume)
                <input
                  className="form-control"
                  value={draft.storage.persistencePath}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      storage: { ...draft.storage, persistencePath: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Workspace path (in container)
                <input
                  className="form-control"
                  value={draft.storage.workspacePath}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      storage: { ...draft.storage, workspacePath: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Host workspace root (optional, for relay only)
                <input
                  className="form-control"
                  value={draft.storage.hostWorkspaceRoot}
                  placeholder="/Users/you/projects — maps workspace paths for OpenClaw on host"
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      storage: { ...draft.storage, hostWorkspaceRoot: e.target.value },
                    })
                  }
                />
              </label>
              <p className="form-hint">
                Changing persistence path requires remounting the Docker volume and restarting
                the container. Do not mount the host home directory; bind specific folders to{" "}
                <code>/data/workspace</code> if needed.
              </p>
            </>
          )}

          {tab === "agents" && (
            <>
              <p className="form-hint">
                Register OpenClaw agents here. Assign them to roles on the Roles & tasks tab.
              </p>
              {draft.agents.map((agent, i) => (
                <div key={agent.id} className="form-section">
                  <SectionHeader title="Agent" onRemove={() => removeAgent(i)} />
                  <label>
                    OpenClaw id / name
                    <input
                      className="form-control"
                      value={agent.name}
                      onChange={(e) => {
                        const agents = [...draft.agents];
                        const name = e.target.value;
                        agents[i] = {
                          ...agent,
                          name,
                          id: slug(name) || agent.id,
                        };
                        updateAgents(agents);
                      }}
                    />
                  </label>
                  <label>
                    Description
                    <input
                      className="form-control"
                      value={agent.description}
                      placeholder="e.g. Handles backend code"
                      onChange={(e) => {
                        const agents = [...draft.agents];
                        agents[i] = { ...agent, description: e.target.value };
                        updateAgents(agents);
                      }}
                    />
                  </label>
                </div>
              ))}
              <div className="toolbar">
                <button type="button" className="primary" onClick={addAgent}>
                  + Add agent
                </button>
              </div>
            </>
          )}

          {tab === "roles" && (
            <>
              <label className="label-check">
                <input
                  type="checkbox"
                  checked={draft.autoAssign}
                  onChange={(e) => setDraft({ ...draft, autoAssign: e.target.checked })}
                />
                Auto-assign agent from role when running a card
              </label>
              <p className="form-hint">
                Each role maps to one agent and defines task types for cards.
              </p>
              {draft.roles.map((role, ri) => (
                <div key={role.id} className="form-section">
                  <SectionHeader
                    title="Role"
                    removeLabel="Remove role"
                    onRemove={() => removeRole(ri)}
                  />
                  <label>
                    Display name
                    <input
                      className="form-control"
                      value={role.name}
                      onChange={(e) => {
                        const roles = [...draft.roles];
                        roles[ri] = {
                          ...role,
                          name: e.target.value,
                          id: slug(e.target.value) || role.id,
                        };
                        updateRoles(roles);
                      }}
                    />
                  </label>
                  <label>
                    Assigned agent
                    <select
                      className="form-control form-control-select"
                      value={role.agentId}
                      onChange={(e) => setRoleAgent(ri, e.target.value)}
                    >
                      <option value="">—</option>
                      {draft.agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                          {a.description ? ` — ${a.description}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {role.taskTypes.map((tt, ti) => (
                    <div key={tt.id} className="form-section-nested">
                      <SectionHeader
                        title="Task type"
                        onRemove={() => removeTaskType(ri, ti)}
                      />
                      <label>
                        Name
                        <input
                          className="form-control"
                          value={tt.name}
                          onChange={(e) => {
                            const roles = [...draft.roles];
                            const taskTypes = [...role.taskTypes];
                            taskTypes[ti] = {
                              ...tt,
                              name: e.target.value,
                              id: slug(e.target.value) || tt.id,
                            };
                            roles[ri] = { ...role, taskTypes };
                            updateRoles(roles);
                          }}
                        />
                      </label>
                      <label>
                        Model type
                        <select
                          className="form-control form-control-select"
                          value={tt.modelType}
                          onChange={(e) => {
                            const roles = [...draft.roles];
                            const taskTypes = [...role.taskTypes];
                            taskTypes[ti] = {
                              ...tt,
                              modelType: e.target.value as "Thinking" | "Standard",
                            };
                            roles[ri] = { ...role, taskTypes };
                            updateRoles(roles);
                          }}
                        >
                          <option value="Thinking">Thinking</option>
                          <option value="Standard">Standard</option>
                        </select>
                      </label>
                      <label className="label-check">
                        <input
                          type="checkbox"
                          checked={tt.autoApprove}
                          onChange={(e) => {
                            const roles = [...draft.roles];
                            const taskTypes = [...role.taskTypes];
                            taskTypes[ti] = { ...tt, autoApprove: e.target.checked };
                            roles[ri] = { ...role, taskTypes };
                            updateRoles(roles);
                          }}
                        />
                        Auto-approve (skip human approval)
                      </label>
                    </div>
                  ))}
                  <button type="button" onClick={() => addTaskType(ri)}>
                    + Add task type
                  </button>
                </div>
              ))}
              <div className="toolbar">
                <button type="button" onClick={addRole}>
                  + Add role
                </button>
              </div>
            </>
          )}

          {tab === "resources" && (
            <>
              <p className="form-hint">
                Use paths under the workspace (e.g. {draft.storage.workspacePath}/my-app) or a
                URL. The host mapping field on Storage applies when the relay runs OpenClaw on
                the host.
              </p>
              {draft.resources.map((res, i) => (
                <div key={res.id} className="form-section">
                  <SectionHeader title="Resource" onRemove={() => removeResource(i)} />
                  <label>
                    Label (shown on cards)
                    <input
                      className="form-control"
                      value={res.name}
                      onChange={(e) => {
                        const resources = [...draft.resources];
                        resources[i] = {
                          ...res,
                          name: e.target.value,
                          id: slug(e.target.value) || res.id,
                        };
                        updateResources(resources);
                      }}
                    />
                  </label>
                  <label>
                    Path or URL
                    <input
                      className="form-control"
                      value={res.path}
                      placeholder={`${draft.storage.workspacePath}/my-project or https://…`}
                      onChange={(e) => {
                        const resources = [...draft.resources];
                        resources[i] = { ...res, path: e.target.value };
                        updateResources(resources);
                      }}
                    />
                  </label>
                  <label>
                    Details
                    <input
                      className="form-control"
                      value={res.details}
                      placeholder="Short note for operators"
                      onChange={(e) => {
                        const resources = [...draft.resources];
                        resources[i] = { ...res, details: e.target.value };
                        updateResources(resources);
                      }}
                    />
                  </label>
                </div>
              ))}
              <div className="toolbar">
                <button type="button" className="primary" onClick={addResource}>
                  + Add resource
                </button>
              </div>
            </>
          )}
        </div>

        <div className="toolbar settings-footer">
          <button type="button" className="primary" onClick={() => void save()}>
            Save settings
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
