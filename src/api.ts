import type {
  Card,
  CardEvent,
  Settings,
  Schedule,
  OccurrencesResponse,
  AgendaResponse,
} from "./types";

const base = "/api";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${url}`, {
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((body as { error?: string }).error || `HTTP ${res.status}`);
  }
  return body as T;
}

export const api = {
  cards: () => request<Card[]>("/cards"),
  card: (id: string) => request<Card>(`/cards/${id}`),
  createCard: (data: { title: string; description?: string }) =>
    request<Card>("/cards", { method: "POST", body: JSON.stringify(data) }),
  patchCard: (id: string, data: Partial<Card>) =>
    request<Card>(`/cards/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  run: (id: string) => request<Card>(`/cards/${id}/run`, { method: "POST" }),
  stop: (id: string) => request<Card>(`/cards/${id}/stop`, { method: "POST" }),
  approve: (id: string) => request<Card>(`/cards/${id}/approve`, { method: "POST" }),
  reject: (id: string, notes: string) =>
    request<Card>(`/cards/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),
  terminal: async (id: string, lines = 200) => {
    const res = await fetch(`${base}/cards/${id}/terminal?lines=${lines}`);
    return res.text();
  },
  logs: (id: string) => request<CardEvent[]>(`/cards/${id}/logs`),
  settings: () => request<Settings>("/settings"),
  saveSettings: (s: Settings) =>
    request<Settings>("/settings", { method: "PUT", body: JSON.stringify(s) }),

  schedules: () => request<Schedule[]>("/schedules"),
  schedule: (id: string) => request<Schedule>(`/schedules/${id}`),
  createSchedule: (data: Partial<Schedule>) =>
    request<Schedule>("/schedules", { method: "POST", body: JSON.stringify(data) }),
  updateSchedule: (id: string, data: Partial<Schedule>) =>
    request<Schedule>(`/schedules/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteSchedule: (id: string) =>
    request<{ ok: boolean }>(`/schedules/${id}`, { method: "DELETE" }),
  occurrences: (id: string, until?: string, limit = 1000) => {
    const q = new URLSearchParams();
    if (until) q.set("until", until);
    q.set("limit", String(limit));
    return request<OccurrencesResponse>(`/schedules/${id}/occurrences?${q.toString()}`);
  },
  instances: (id: string) => request<Card[]>(`/schedules/${id}/instances`),
  allOccurrences: (until?: string) =>
    request<AgendaResponse>(`/occurrences${until ? `?until=${encodeURIComponent(until)}` : ""}`),
  runScheduleNow: (id: string) =>
    request<{ created: number; cards: Card[] }>(`/schedules/${id}/run-now`, {
      method: "POST",
    }),
};
