import { useEffect, useState } from "react";
import type { Card, CardEvent, Schedule, Settings } from "./types";
import { resourceLabel } from "./types";
import { api } from "./api";
import { allowedTargets } from "./workflow";
import { describeRecurrence, formatDateTime } from "./recurrence";

type Props = {
  cardId: string;
  settings: Settings;
  onClose: () => void;
  onUpdated: () => void;
  initialEdit?: boolean;
};

export function CardDetail({
  cardId,
  settings,
  onClose,
  onUpdated,
  initialEdit = false,
}: Props) {
  const [card, setCard] = useState<Card | null>(null);
  const [draft, setDraft] = useState<Card | null>(null);
  const [edit, setEdit] = useState(initialEdit);
  const [terminal, setTerminal] = useState("");
  const [events, setEvents] = useState<CardEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [schedule, setSchedule] = useState<Schedule | null>(null);

  const load = async () => {
    const c = await api.card(cardId);
    setCard(c);
    setDraft(c);
    setEvents(await api.logs(cardId));
    if (c.scheduleId) {
      api.schedule(c.scheduleId).then(setSchedule).catch(() => setSchedule(null));
    } else {
      setSchedule(null);
    }
  };

  useEffect(() => {
    void load().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [cardId]);

  useEffect(() => {
    if (!card || card.status !== "In Progress") return;
    const t = setInterval(() => {
      void api.terminal(card.id).then(setTerminal);
      void api.card(card.id).then((c) => {
        setCard(c);
        if (!edit) setDraft(c);
        onUpdated();
      });
    }, 2000);
    return () => clearInterval(t);
  }, [card?.id, card?.status, edit]);

  if (!card || !draft) return <div className="panel">Loading…</div>;

  const noResource = !draft.resource?.trim() && !draft.description.includes("## Resource");

  const save = async () => {
    setError(null);
    try {
      const saved = await api.patchCard(card.id, draft);
      setCard(saved);
      setDraft(saved);
      setEdit(false);
      onUpdated();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const roles = settings.roles;

  return (
    <div className="panel">
      <button type="button" onClick={onClose}>
        Close
      </button>
      {error && <div className="error-banner">{error}</div>}
      <h2>{edit ? "Edit card" : card.title}</h2>
      {!edit ? (
        <>
          <p>
            <strong>Status:</strong> {card.status} · <strong>Role:</strong> {card.role || "—"}
          </p>
          <p className="meta">
            Agent: {card.assignedAgent || "—"} · Model: {card.modelType || "—"} ·{" "}
            {card.approvalMode}
          </p>
          <p>{card.description || "No description"}</p>
          <p>
            <strong>Resource:</strong>{" "}
            {card.resource
              ? resourceLabel(settings, card.resource) || card.resource
              : "(none)"}
            {noResource && card.status === "Planned" && (
              <span className="warn-text"> — required before run</span>
            )}
          </p>
          {card.scheduleId && (
            <p className="schedule-note">
              <strong>⟳ Scheduled instance</strong>
              {card.scheduledFor && (
                <> · occurrence {formatDateTime(card.scheduledFor, schedule?.timezone)}</>
              )}
              {schedule && (
                <>
                  <br />
                  From schedule “{schedule.title}” — {describeRecurrence(schedule)}
                </>
              )}
            </p>
          )}
        </>
      ) : (
        <div className="form-grid">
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
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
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
              {(roles.find((r) => r.name === draft.role)?.taskTypes || []).map((t) => (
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
                value={
                  settings.resources.some((r) => r.path === draft.resource)
                    ? draft.resource
                    : ""
                }
                onChange={(e) => {
                  if (e.target.value) setDraft({ ...draft, resource: e.target.value });
                }}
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
          {!settings.autoAssign && (
            <label>
              Assigned agent
              <select
                className="form-control form-control-select"
                value={draft.assignedAgent}
                onChange={(e) => setDraft({ ...draft, assignedAgent: e.target.value })}
              >
                <option value="">—</option>
                {settings.agents.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Tags (comma-separated)
            <input
              className="form-control"
              value={draft.tags.join(", ")}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  tags: e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label>
            Start date
            <input
              className="form-control"
              type="date"
              value={draft.startDate?.slice(0, 10) || ""}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
            />
          </label>
          <label>
            Due date
            <input
              className="form-control"
              type="date"
              value={draft.dueDate?.slice(0, 10) || ""}
              onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
            />
          </label>
        </div>
      )}
      <div className="toolbar">
        {!edit ? (
          <button type="button" className="primary" onClick={() => setEdit(true)}>
            Edit
          </button>
        ) : (
          <>
            <button type="button" className="primary" onClick={() => void save()}>
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(card);
                setEdit(false);
              }}
            >
              Cancel
            </button>
          </>
        )}
        <button
          type="button"
          disabled={noResource}
          title={noResource ? "Set resource first" : ""}
          onClick={() =>
            void api.run(card.id).then(() => {
              void load();
              onUpdated();
            }).catch((e) => setError(e instanceof Error ? e.message : String(e)))
          }
        >
          Run
        </button>
        {card.status === "In Progress" && (
          <button
            type="button"
            onClick={() =>
              void api.stop(card.id).then(() => {
                void load();
                onUpdated();
              })
            }
          >
            Stop
          </button>
        )}
        {(card.status === "Approval" || card.status === "Review") && (
          <>
            <button
              type="button"
              className="primary"
              onClick={() =>
                void api.approve(card.id).then(() => {
                  void load();
                  onUpdated();
                })
              }
            >
              Approve
            </button>
            <input
              className="form-control"
              placeholder="Rejection notes"
              value={rejectNotes}
              onChange={(e) => setRejectNotes(e.target.value)}
              style={{ flex: 1 }}
            />
            <button
              type="button"
              onClick={() =>
                void api.reject(card.id, rejectNotes).then(() => {
                  void load();
                  onUpdated();
                }).catch((e) => setError(e instanceof Error ? e.message : String(e)))
              }
            >
              Reject
            </button>
          </>
        )}
        <select
          className="form-control form-control-select"
          value={card.status}
          onChange={(e) => {
            const to = e.target.value as Card["status"];
            if (to === card.status) return;
            void api
              .patchCard(card.id, { status: to })
              .then(() => {
                void load();
                onUpdated();
              })
              .catch((err) => setError(err instanceof Error ? err.message : String(err)));
          }}
        >
          <option value={card.status}>Current: {card.status}</option>
          {allowedTargets(card.status).map((s) => (
            <option key={s} value={s}>
              Move to {s}
            </option>
          ))}
        </select>
      </div>
      {card.status === "In Progress" && (
        <>
          <strong>Terminal</strong>
          <div className="terminal">{terminal || "Waiting for output…"}</div>
        </>
      )}
      <ul className="events">
        <strong>Events</strong>
        {events.length === 0 ? (
          <li>No events yet</li>
        ) : (
          events.map((ev) => (
            <li key={ev.id}>
              {ev.createdAt} — {ev.type}{" "}
              {ev.payload.from
                ? `${String(ev.payload.from)} → ${String(ev.payload.to)}`
                : ""}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
