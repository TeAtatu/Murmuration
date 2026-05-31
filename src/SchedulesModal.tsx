import { useCallback, useEffect, useMemo, useState } from "react";
import type { Card, Occurrence, Schedule, Settings } from "./types";
import { api } from "./api";
import { ScheduleCalendar } from "./ScheduleCalendar";
import {
  WEEKDAY_LABELS,
  cronToForm,
  formToCron,
  describeRecurrence,
  describeCron,
  formatDateTime,
  groupByMonth,
  type Frequency,
  type RecurrenceForm,
} from "./recurrence";

type Props = {
  settings: Settings;
  onClose: () => void;
  onChanged: () => void;
  /** Open a materialized instance card (closes the modal). */
  onOpenInstance?: (cardId: string) => void;
};

type Mode = "view" | "edit" | "new";
type TopView = "calendar" | "manage";

const browserTz = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
})();

function blankSchedule(): Schedule {
  return {
    id: "",
    title: "",
    description: "",
    role: "",
    taskType: "",
    resource: "",
    tags: [],
    recurrence: "recurring",
    cron: "0 9 * * *",
    timezone: browserTz,
    startDate: "",
    endDate: "",
    enabled: true,
    autoRun: false,
    lastRunAt: "",
    nextRunAt: "",
    createdAt: "",
    updatedAt: "",
  };
}

function toLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

export function SchedulesModal({ settings, onClose, onChanged, onOpenInstance }: Props) {
  const [topView, setTopView] = useState<TopView>("calendar");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState<Schedule>(blankSchedule());
  const [form, setForm] = useState<RecurrenceForm>(cronToForm("0 9 * * *"));
  const [viewTab, setViewTab] = useState<"upcoming" | "instances">("upcoming");
  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [instances, setInstances] = useState<Card[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const list = await api.schedules();
    setSchedules(list);
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
  }, [selectedId]);

  useEffect(() => {
    void refresh().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [refresh]);

  const selected = useMemo(
    () => schedules.find((s) => s.id === selectedId) || null,
    [schedules, selectedId],
  );

  const loadDetail = useCallback(async (id: string) => {
    const [occ, inst] = await Promise.all([api.occurrences(id), api.instances(id)]);
    setOccurrences(occ.occurrences);
    setInstances(inst);
  }, []);

  useEffect(() => {
    if (mode === "view" && selectedId) {
      void loadDetail(selectedId).catch((e) =>
        setError(e instanceof Error ? e.message : String(e)),
      );
    }
  }, [mode, selectedId, loadDetail]);

  const startNew = () => {
    const blank = blankSchedule();
    setDraft(blank);
    setForm(cronToForm(blank.cron));
    setMode("new");
    setError(null);
  };

  const startEdit = (s: Schedule) => {
    setDraft({ ...s });
    setForm(cronToForm(s.cron || "0 9 * * *"));
    setMode("edit");
    setError(null);
  };

  const effectiveCron = draft.recurrence === "recurring" ? formToCron(form) : "";

  const save = async () => {
    setError(null);
    const payload: Partial<Schedule> = {
      ...draft,
      cron: draft.recurrence === "recurring" ? effectiveCron : "",
    };
    try {
      const saved =
        mode === "new"
          ? await api.createSchedule(payload)
          : await api.updateSchedule(draft.id, payload);
      await refresh();
      setSelectedId(saved.id);
      setMode("view");
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const remove = async (id: string) => {
    setError(null);
    try {
      await api.deleteSchedule(id);
      setSelectedId(null);
      await refresh();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const toggleEnabled = async (s: Schedule) => {
    try {
      await api.updateSchedule(s.id, { enabled: !s.enabled });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const runNow = async (id: string) => {
    try {
      await api.runScheduleNow(id);
      await refresh();
      await loadDetail(id);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const roles = settings.roles;
  const monthGroups = groupByMonth(occurrences, selected?.timezone);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal schedules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="schedules-head">
          <h2>Schedules</h2>
          <div className="toolbar">
            <div className="settings-tabs">
              <button
                type="button"
                className={topView === "calendar" ? "active" : ""}
                onClick={() => setTopView("calendar")}
              >
                Calendar
              </button>
              <button
                type="button"
                className={topView === "manage" ? "active" : ""}
                onClick={() => setTopView("manage")}
              >
                Manage
              </button>
            </div>
            {topView === "manage" && (
              <button type="button" className="primary" onClick={startNew}>
                + New schedule
              </button>
            )}
            <button type="button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        {error && <div className="error-banner">{error}</div>}

        {topView === "calendar" && (
          <ScheduleCalendar
            onOpenInstance={
              onOpenInstance
                ? (cardId) => {
                    onClose();
                    onOpenInstance(cardId);
                  }
                : undefined
            }
          />
        )}

        {topView === "manage" && (
        <div className="schedules-body">
          <aside className="schedules-list">
            {schedules.length === 0 && <p className="form-hint">No schedules yet.</p>}
            {schedules.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`schedule-row ${selectedId === s.id ? "selected" : ""}`}
                onClick={() => {
                  setSelectedId(s.id);
                  setMode("view");
                }}
              >
                <div className="title">
                  {s.title}
                  {!s.enabled && <span className="badge muted"> paused</span>}
                  {s.recurrence === "once" && <span className="badge"> one-off</span>}
                </div>
                <div className="meta">{describeRecurrence(s)}</div>
                <div className="meta">
                  Next: {s.nextRunAt ? formatDateTime(s.nextRunAt, s.timezone) : "—"}
                </div>
              </button>
            ))}
          </aside>

          <section className="schedules-detail">
            {mode === "view" && !selected && (
              <p className="form-hint">Select a schedule, or create a new one.</p>
            )}

            {mode === "view" && selected && (
              <>
                <div className="schedules-head">
                  <h3>{selected.title}</h3>
                  <div className="toolbar">
                    <button type="button" onClick={() => toggleEnabled(selected)}>
                      {selected.enabled ? "Pause" : "Resume"}
                    </button>
                    <button type="button" onClick={() => runNow(selected.id)}>
                      Run now
                    </button>
                    <button type="button" className="primary" onClick={() => startEdit(selected)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => void remove(selected.id)}>
                      Delete
                    </button>
                  </div>
                </div>
                <p className="meta">
                  {describeRecurrence(selected)} · {selected.timezone}
                  {selected.autoRun ? " · auto-run" : ""}
                </p>
                {selected.description && <p>{selected.description}</p>}
                <p className="meta">
                  Role: {selected.role || "—"} · Resource: {selected.resource || "—"}
                </p>

                <div className="settings-tabs">
                  <button
                    type="button"
                    className={viewTab === "upcoming" ? "active" : ""}
                    onClick={() => setViewTab("upcoming")}
                  >
                    Upcoming ({occurrences.length})
                  </button>
                  <button
                    type="button"
                    className={viewTab === "instances" ? "active" : ""}
                    onClick={() => setViewTab("instances")}
                  >
                    Instances ({instances.length})
                  </button>
                </div>

                {viewTab === "upcoming" && (
                  <div className="occurrence-agenda">
                    <p className="form-hint">
                      Planned occurrences up to one year ahead (times shown in{" "}
                      {selected.timezone}).
                    </p>
                    {occurrences.length === 0 && <p>No upcoming occurrences.</p>}
                    {monthGroups.map((g) => (
                      <div key={g.label} className="agenda-group">
                        <div className="agenda-month">{g.label}</div>
                        <ul>
                          {g.items.map((o) => {
                            const occ = o as Occurrence;
                            return (
                              <li key={occ.at}>
                                {formatDateTime(occ.at, selected.timezone)}
                                {occ.instanceId ? (
                                  <span className="badge"> instance created</span>
                                ) : (
                                  <span className="badge muted"> planned</span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {viewTab === "instances" && (
                  <ul className="events">
                    {instances.length === 0 && <li>No instances generated yet.</li>}
                    {instances.map((c) => (
                      <li key={c.id}>
                        {c.scheduledFor ? formatDateTime(c.scheduledFor, selected.timezone) : "—"} —{" "}
                        <strong>{c.status}</strong> · {c.title}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {(mode === "edit" || mode === "new") && (
              <ScheduleForm
                draft={draft}
                setDraft={setDraft}
                form={form}
                setForm={setForm}
                effectiveCron={effectiveCron}
                roles={roles}
                settings={settings}
                onSave={() => void save()}
                onCancel={() => {
                  setMode("view");
                  setError(null);
                }}
              />
            )}
          </section>
        </div>
        )}
      </div>
    </div>
  );
}

function ScheduleForm({
  draft,
  setDraft,
  form,
  setForm,
  effectiveCron,
  roles,
  settings,
  onSave,
  onCancel,
}: {
  draft: Schedule;
  setDraft: (s: Schedule) => void;
  form: RecurrenceForm;
  setForm: (f: RecurrenceForm) => void;
  effectiveCron: string;
  roles: Settings["roles"];
  settings: Settings;
  onSave: () => void;
  onCancel: () => void;
}) {
  const taskTypes = roles.find((r) => r.name === draft.role)?.taskTypes || [];
  return (
    <div className="form-grid">
      <h3>{draft.id ? "Edit schedule" : "New schedule"}</h3>
      <label>
        Title
        <input
          className="form-control"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
      </label>
      <label>
        Description
        <textarea
          className="form-control form-control-textarea"
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </label>
      <label>
        Role
        <select
          className="form-control form-control-select"
          value={draft.role}
          onChange={(e) => setDraft({ ...draft, role: e.target.value, taskType: "" })}
        >
          <option value="">—</option>
          {roles.map((r) => (
            <option key={r.id} value={r.name}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Task type
        <select
          className="form-control form-control-select"
          value={draft.taskType}
          onChange={(e) => setDraft({ ...draft, taskType: e.target.value })}
        >
          <option value="">—</option>
          {taskTypes.map((t) => (
            <option key={t.id} value={t.name}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field-stack">
        Resource
        {settings.resources.length > 0 && (
          <select
            className="form-control form-control-select"
            value={settings.resources.some((r) => r.path === draft.resource) ? draft.resource : ""}
            onChange={(e) => e.target.value && setDraft({ ...draft, resource: e.target.value })}
          >
            <option value="">— Select from catalog —</option>
            {settings.resources.map((r) => (
              <option key={r.id} value={r.path}>
                {r.name}
                {r.details ? ` — ${r.details}` : ""}
              </option>
            ))}
          </select>
        )}
        <input
          className="form-control"
          placeholder="Path, repo directory, or URL"
          value={draft.resource}
          onChange={(e) => setDraft({ ...draft, resource: e.target.value })}
        />
      </label>

      <label>
        Repeat
        <select
          className="form-control form-control-select"
          value={draft.recurrence}
          onChange={(e) =>
            setDraft({ ...draft, recurrence: e.target.value as Schedule["recurrence"] })
          }
        >
          <option value="once">One-off (single run)</option>
          <option value="recurring">Recurring (schedule)</option>
        </select>
      </label>

      {draft.recurrence === "once" ? (
        <label>
          Run at
          <input
            className="form-control"
            type="datetime-local"
            value={toLocalInput(draft.startDate)}
            onChange={(e) => setDraft({ ...draft, startDate: fromLocalInput(e.target.value) })}
          />
        </label>
      ) : (
        <RecurrenceBuilder form={form} setForm={setForm} cron={effectiveCron} />
      )}

      <label>
        Timezone (IANA, e.g. Pacific/Auckland)
        <input
          className="form-control"
          value={draft.timezone}
          onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
        />
      </label>

      {draft.recurrence === "recurring" && (
        <>
          <label>
            First occurrence on/after (optional)
            <input
              className="form-control"
              type="datetime-local"
              value={toLocalInput(draft.startDate)}
              onChange={(e) => setDraft({ ...draft, startDate: fromLocalInput(e.target.value) })}
            />
          </label>
          <label>
            Stop after (optional)
            <input
              className="form-control"
              type="datetime-local"
              value={toLocalInput(draft.endDate)}
              onChange={(e) => setDraft({ ...draft, endDate: fromLocalInput(e.target.value) })}
            />
          </label>
        </>
      )}

      <label>
        Tags (comma-separated)
        <input
          className="form-control"
          value={draft.tags.join(", ")}
          onChange={(e) =>
            setDraft({
              ...draft,
              tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean),
            })
          }
        />
      </label>

      <label className="label-check">
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
        />
        Enabled
      </label>
      <label className="label-check">
        <input
          type="checkbox"
          checked={draft.autoRun}
          onChange={(e) => setDraft({ ...draft, autoRun: e.target.checked })}
        />
        Auto-run agent when an instance is created (otherwise it waits in Planned)
      </label>

      <div className="toolbar">
        <button type="button" className="primary" onClick={onSave}>
          Save schedule
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function RecurrenceBuilder({
  form,
  setForm,
  cron,
}: {
  form: RecurrenceForm;
  setForm: (f: RecurrenceForm) => void;
  cron: string;
}) {
  const toggleWeekday = (d: number) => {
    const has = form.weekdays.includes(d);
    setForm({
      ...form,
      weekdays: has ? form.weekdays.filter((x) => x !== d) : [...form.weekdays, d],
    });
  };

  return (
    <div className="recurrence-builder">
      <label>
        Frequency
        <select
          className="form-control form-control-select"
          value={form.frequency}
          onChange={(e) => setForm({ ...form, frequency: e.target.value as Frequency })}
        >
          <option value="hourly">Hourly</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="custom">Custom cron</option>
        </select>
      </label>

      {form.frequency === "hourly" && (
        <label>
          At minute
          <input
            className="form-control"
            type="number"
            min={0}
            max={59}
            value={form.minute}
            onChange={(e) => setForm({ ...form, minute: Number(e.target.value) })}
          />
        </label>
      )}

      {(form.frequency === "daily" ||
        form.frequency === "weekly" ||
        form.frequency === "monthly") && (
        <label>
          At time (HH:MM)
          <input
            className="form-control"
            type="time"
            value={`${String(form.hour).padStart(2, "0")}:${String(form.minute).padStart(2, "0")}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(":").map(Number);
              setForm({ ...form, hour: h || 0, minute: m || 0 });
            }}
          />
        </label>
      )}

      {form.frequency === "weekly" && (
        <div className="field-stack">
          <span>On days</span>
          <div className="weekday-row">
            {WEEKDAY_LABELS.map((label, d) => (
              <button
                key={label}
                type="button"
                className={`weekday ${form.weekdays.includes(d) ? "active" : ""}`}
                onClick={() => toggleWeekday(d)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {form.frequency === "monthly" && (
        <label>
          On day of month
          <input
            className="form-control"
            type="number"
            min={1}
            max={31}
            value={form.monthday}
            onChange={(e) => setForm({ ...form, monthday: Number(e.target.value) })}
          />
        </label>
      )}

      {form.frequency === "custom" && (
        <label>
          Cron expression (min hour day-of-month month day-of-week)
          <input
            className="form-control"
            placeholder="0 9 * * 1-5"
            value={form.cron}
            onChange={(e) => setForm({ ...form, cron: e.target.value })}
          />
        </label>
      )}

      <p className="form-hint">
        {describeCron(cron)} · <code>{cron || "—"}</code>
      </p>
    </div>
  );
}
