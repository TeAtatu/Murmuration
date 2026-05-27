import { useCallback, useEffect, useMemo, useState } from "react";
import { api, type RequirementDetail } from "./api";
import type { RequirementListItem, RequirementPayload, ValidationResult } from "./types";
import { logUi } from "./log";
import { detailToPayload } from "./requirementDetail/detailToPayload";
import { RequirementDetailView } from "./requirementDetail/RequirementDetailView";
import { RequirementDetailEdit } from "./requirementDetail/RequirementDetailEdit";

type ViewMode = "view" | "edit";

function groupByComponent(items: RequirementListItem[]) {
  const map = new Map<string, RequirementListItem[]>();
  for (const item of items) {
    const list = map.get(item.componentLabel) ?? [];
    list.push(item);
    map.set(item.componentLabel, list);
  }
  return map;
}

export function App() {
  const [projectName, setProjectName] = useState("");
  const [components, setComponents] = useState<{ id: string; label: string }[]>([]);
  const [items, setItems] = useState<RequirementListItem[]>([]);
  const [selected, setSelected] = useState<{
    componentId: string;
    filename: string;
  } | null>(null);
  const [detail, setDetail] = useState<RequirementDetail | null>(null);
  const [draft, setDraft] = useState<RequirementPayload | null>(null);
  const [mode, setMode] = useState<ViewMode>("view");
  const [isNewFile, setIsNewFile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveValidation, setSaveValidation] = useState<ValidationResult | null>(null);

  const [filterComponent, setFilterComponent] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [searchQ, setSearchQ] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [addComponentId, setAddComponentId] = useState("");

  const loadList = useCallback(async () => {
    try {
      const data = await api.list({
        component: filterComponent || undefined,
        priority: filterPriority || undefined,
        q: searchQ || undefined,
      });
      setItems(data.items);
      setProjectName(data.projectName);
      setManifestError(null);
    } catch (e) {
      logUi("error", "Failed to load requirements list", {}, e);
      setManifestError(e instanceof Error ? e.message : String(e));
      setItems([]);
    }
  }, [filterComponent, filterPriority, searchQ]);

  const loadManifest = useCallback(async () => {
    try {
      const { manifest } = await api.manifest();
      setComponents(manifest.components.map((c) => ({ id: c.id, label: c.label })));
      setAddComponentId((prev) => prev || manifest.components[0]?.id || "");
    } catch (e) {
      setManifestError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadManifest();
      await loadList();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only
  }, []);

  useEffect(() => {
    if (!loading) void loadList();
  }, [filterComponent, filterPriority, searchQ, loading, loadList]);

  const openRequirement = async (componentId: string, filename: string) => {
    setActionError(null);
    setSaveValidation(null);
    setSelected({ componentId, filename });
    setIsNewFile(false);
    try {
      const d = await api.get(componentId, filename);
      setDetail(d);
      setDraft(detailToPayload(d));
      setMode("view");
    } catch (e) {
      logUi("error", "Failed to open requirement", { action: "open", componentId, filename }, e);
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleCreate = async () => {
    setActionError(null);
    try {
      const d = await api.create(addComponentId);
      setShowAddModal(false);
      setIsNewFile(true);
      setSelected({ componentId: d.componentId, filename: d.filename });
      setDetail(d);
      setDraft(detailToPayload(d));
      setMode("edit");
      await loadList();
    } catch (e) {
      logUi("error", "Failed to create requirement", { action: "create", componentId: addComponentId }, e);
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleCancel = async () => {
    if (isNewFile && selected) {
      try {
        await api.remove(selected.componentId, selected.filename);
      } catch {
        /* ignore */
      }
      setIsNewFile(false);
    }
    if (detail) {
      setDraft(detailToPayload(detail));
    }
    setMode("view");
    setSaveValidation(null);
    setActionError(null);
    await loadList();
    if (isNewFile) {
      setSelected(null);
      setDetail(null);
      setDraft(null);
    }
  };

  const handleSave = async () => {
    if (!selected || !draft) return;
    setActionError(null);
    setSaveValidation(null);
    draft.metadata.id = selected.filename.replace(/\.md$/i, "");
    try {
      const validation = await api.validate(
        selected.componentId,
        selected.filename,
        draft,
        "save",
      );
      if (!validation.valid) {
        setSaveValidation(validation);
        return;
      }
      const saved = await api.save(
        selected.componentId,
        selected.filename,
        draft,
      );
      setDetail(saved);
      setDraft(detailToPayload(saved));
      setMode("view");
      setIsNewFile(false);
      await loadList();
    } catch (e) {
      logUi("error", "Failed to save requirement", {
        action: "save",
        componentId: selected.componentId,
        filename: selected.filename,
      }, e);
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  const updateDraft = (patch: Partial<RequirementPayload>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const grouped = useMemo(() => groupByComponent(items), [items]);

  if (loading) {
    return <div className="empty">Loading Expectations…</div>;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>Expectations</h1>
          <div className="subtitle">{projectName || "Requirements"}</div>
        </div>
        <div className="filters">
          <label>
            Component
            <select
              value={filterComponent}
              onChange={(e) => setFilterComponent(e.target.value)}
            >
              <option value="">All</option>
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="">All</option>
              <option value="Must">Must</option>
              <option value="Should">Should</option>
              <option value="Could">Could</option>
            </select>
          </label>
          <label>
            Search
            <input
              type="search"
              placeholder="ID, title, text…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
            />
          </label>
          <button type="button" className="primary" onClick={() => setShowAddModal(true)}>
            + Add requirement
          </button>
        </div>
        <div className="req-list">
          {manifestError && !items.length ? (
            <div className="error-banner sidebar-error">{manifestError}</div>
          ) : items.length === 0 ? (
            <div className="empty list-empty">No requirements match filters.</div>
          ) : (
            [...grouped.entries()].map(([label, rows]) => (
              <div key={label}>
                <div className="req-group-title">{label}</div>
                {rows.map((row) => (
                  <button
                    key={`${row.componentId}-${row.filename}`}
                    type="button"
                    className={`req-row ${
                      selected?.componentId === row.componentId &&
                      selected?.filename === row.filename
                        ? "active"
                        : ""
                    }`}
                    onClick={() => openRequirement(row.componentId, row.filename)}
                  >
                    <span className="id">
                      {row.metadata.id || row.filename}
                      {row.warnings.length > 0 && (
                        <span
                          className="warn-dot"
                          title={row.warnings.map((w) => w.message).join("\n")}
                        />
                      )}
                    </span>
                    <div className="meta">
                      {row.title} · {row.metadata.priority} · {row.metadata.owner}
                    </div>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </aside>

      <main className="main">
        {actionError && <div className="error-banner">{actionError}</div>}
        {saveValidation && !saveValidation.valid && (
          <div className="error-banner">
            <strong>Validation failed</strong>
            <ul className="validation-list errors">
              {saveValidation.errors.map((e) => (
                <li key={e.rule}>{e.message}</li>
              ))}
            </ul>
          </div>
        )}

        {!selected || !draft ? (
          <div className="empty">
            <p>Select a requirement from the list, or add a new one.</p>
          </div>
        ) : mode === "view" && detail ? (
          <>
            <div className="toolbar">
              <button type="button" className="primary" onClick={() => setMode("edit")}>
                Edit
              </button>
            </div>
            <RequirementDetailView detail={detail} />
          </>
        ) : (
          <>
            <div className="toolbar">
              <button type="button" className="primary" onClick={handleSave}>
                Save
              </button>
              <button type="button" onClick={handleCancel}>
                Cancel
              </button>
            </div>
            <RequirementDetailEdit
              draft={draft}
              onChange={updateDraft}
              onBlockedRemove={setActionError}
            />
          </>
        )}
      </main>

      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add requirement</h2>
            <label>
              Component
              <select
                value={addComponentId}
                onChange={(e) => setAddComponentId(e.target.value)}
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="modal-actions">
              <button type="button" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button type="button" className="primary" onClick={handleCreate}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
