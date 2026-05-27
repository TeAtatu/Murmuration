import type {
  RequirementListItem,
  RequirementPayload,
  ValidationResult,
} from "./types";
import { logUi } from "./log";

export interface ManifestResponse {
  manifest: {
    projectName: string;
    components: { id: string; label: string; path: string; idPattern: string }[];
  };
  path: string;
}

export interface RequirementDetail extends RequirementPayload {
  componentId: string;
  componentLabel: string;
  filename: string;
  raw: string;
  validation: ValidationResult;
}

const base = "/api";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${base}${url}`, {
      headers: { "Content-Type": "application/json", ...init?.headers },
      ...init,
    });
  } catch (err) {
    logUi("error", "API request failed (network)", { url: `${base}${url}` }, err);
    throw new Error(
      "Cannot reach the Expectations API. From components/expectations run: npm run dev",
    );
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    logUi("error", "API request failed", {
      url: `${base}${url}`,
      status: res.status,
      error: (body as { error?: string }).error,
    });
    throw new Error(
      (body as { error?: string }).error ||
        (body as { validation?: ValidationResult }).validation?.errors
          ?.map((e) => e.message)
          .join("; ") ||
        `Request failed (${res.status})`,
    );
  }
  return body as T;
}

export const api = {
  health: () => request<{ status: string; manifest: boolean }>("/health"),
  manifest: () => request<ManifestResponse>("/manifest"),
  list: (params: { component?: string; priority?: string; q?: string }) => {
    const q = new URLSearchParams();
    if (params.component) q.set("component", params.component);
    if (params.priority) q.set("priority", params.priority);
    if (params.q) q.set("q", params.q);
    const qs = q.toString();
    return request<{ items: RequirementListItem[]; projectName: string }>(
      `/requirements${qs ? `?${qs}` : ""}`,
    );
  },
  get: (componentId: string, filename: string) =>
    request<RequirementDetail>(
      `/requirements/${encodeURIComponent(componentId)}/${encodeURIComponent(filename)}`,
    ),
  create: (componentId: string) =>
    request<RequirementDetail>("/requirements", {
      method: "POST",
      body: JSON.stringify({ componentId }),
    }),
  save: (componentId: string, filename: string, data: RequirementPayload) =>
    request<RequirementDetail>(
      `/requirements/${encodeURIComponent(componentId)}/${encodeURIComponent(filename)}`,
      {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  validate: (
    componentId: string,
    filename: string,
    data: RequirementPayload,
    mode: "save" | "index" = "save",
  ) =>
    request<ValidationResult>("/validate", {
      method: "POST",
      body: JSON.stringify({ componentId, filename, data, mode }),
    }),
  remove: (componentId: string, filename: string) =>
    request<{ ok: boolean }>(
      `/requirements/${encodeURIComponent(componentId)}/${encodeURIComponent(filename)}`,
      { method: "DELETE" },
    ),
};
