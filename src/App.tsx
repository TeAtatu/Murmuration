import { useCallback, useEffect, useState } from "react";
import type { Card, CardStatus, Settings } from "./types";
import { STATUSES } from "./types";
import { api } from "./api";
import { canTransition } from "./workflow";
import { CardDetail } from "./CardDetail";
import { SettingsModal } from "./SettingsModal";
import { SchedulesModal } from "./SchedulesModal";
import "./App.css";

export function App() {
  const [cards, setCards] = useState<Card[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openInEdit, setOpenInEdit] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSchedules, setShowSchedules] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const refresh = useCallback(async () => {
    const [c, s] = await Promise.all([api.cards(), api.settings()]);
    setCards(c);
    setSettings(s);
    setError(null);
  }, []);

  useEffect(() => {
    void refresh().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [refresh]);

  const byStatus = (status: CardStatus) => cards.filter((c) => c.status === status);

  const createCard = async () => {
    if (!newTitle.trim()) {
      setError("Enter a title before adding a card");
      return;
    }
    try {
      const c = await api.createCard({ title: newTitle.trim() });
      setNewTitle("");
      await refresh();
      setOpenInEdit(true);
      setSelectedId(c.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const onDrop = async (cardId: string, toStatus: CardStatus) => {
    const card = cards.find((c) => c.id === cardId);
    if (!card) return;
    if (card.status === toStatus) return;
    if (!canTransition(card.status, toStatus)) {
      setError(`Cannot move from ${card.status} to ${toStatus}`);
      return;
    }
    try {
      await api.patchCard(cardId, { status: toStatus });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (!settings) {
    return <div style={{ padding: "2rem" }}>Loading Murmuration…</div>;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Murmuration</h1>
        <input
          className="form-control"
          placeholder="New card title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void createCard()}
        />
        <button type="button" className="primary" onClick={() => void createCard()}>
          Add card
        </button>
        <button type="button" onClick={() => setShowSchedules(true)}>
          Schedules
        </button>
        <button type="button" onClick={() => setShowSettings(true)}>
          Settings
        </button>
      </header>
      {error && <div className="error-banner board-error">{error}</div>}
      <div className="board">
        {STATUSES.map((status) => (
          <div
            key={status}
            className="column"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/card-id");
              if (id) void onDrop(id, status);
            }}
          >
            <div className="column-header">
              {status} ({byStatus(status).length})
            </div>
            <div className="column-body">
              {byStatus(status).map((card) => {
                const noRes =
                  !card.resource?.trim() &&
                  !card.description.includes("## Resource") &&
                  card.status === "Planned";
                return (
                  <button
                    key={card.id}
                    type="button"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/card-id", card.id)}
                    className={`card-tile ${selectedId === card.id ? "selected" : ""} ${noRes ? "no-resource" : ""}`}
                    onClick={() => {
                      setOpenInEdit(false);
                      setSelectedId(card.id);
                    }}
                  >
                    <div className="title">
                      {card.title}
                      {card.scheduleId && (
                        <span className="badge" title="Created from a schedule">
                          {" "}
                          ⟳ scheduled
                        </span>
                      )}
                    </div>
                    <div className="meta">
                      {card.role || "No role"} · {card.approvalMode}
                      {noRes ? " · ⚠ no resource" : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {selectedId && (
        <div
          className="panel-overlay"
          onClick={() => {
            setSelectedId(null);
            setOpenInEdit(false);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <CardDetail
              cardId={selectedId}
              settings={settings}
              initialEdit={openInEdit}
              onClose={() => {
                setSelectedId(null);
                setOpenInEdit(false);
              }}
              onUpdated={() => void refresh()}
            />
          </div>
        </div>
      )}
      {showSchedules && (
        <SchedulesModal
          settings={settings}
          onClose={() => setShowSchedules(false)}
          onChanged={() => void refresh()}
          onOpenInstance={(cardId) => {
            setShowSchedules(false);
            setOpenInEdit(false);
            setSelectedId(cardId);
          }}
        />
      )}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettings(false)}
          onSaved={(s) => {
            setSettings(s);
            void refresh();
          }}
        />
      )}
    </div>
  );
}
