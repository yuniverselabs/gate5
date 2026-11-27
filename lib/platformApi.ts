export const PLATFORM_API_BASE = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/platform";

export type Operator = { id: string; username: string; role: "owner" | "curator" | "viewer"; can_approve: number };
export type Controls = { relay_paused: number; outbound_paused: number; models_paused: number; publication_paused: number; maintenance_mode: number; updated_at: string };
export type ThreadSummary = { id: string; subject: string; status: string; created_at: string; updated_at: string };
export type RelayMessage = { id: string; direction: string; format: string; content: string; status: string; created_at: string };
export type ResponseDraft = { id: string; content: string; status: string; created_at: string; approved_at: string | null };
export type Translation = { message_id: string; method: string; decoded_text: string | null; interpretation: string | null; created_at: string };
export type PrivateArtwork = { id: string; slug: string; title: string; installation: string; status: string; visibility: string; rights_basis: string; publication_consent_id: string | null; created_at: string; published_at: string | null };

export async function platformRequest<T>(path: string, options: { method?: "GET" | "POST"; body?: object; csrf?: string } = {}): Promise<T> {
  const response = await fetch(`${PLATFORM_API_BASE}${path}`, {
    method: options.method ?? "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.csrf ? { "X-CSRF-Token": options.csrf } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}
