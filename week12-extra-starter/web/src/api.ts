import type { NewJob, PrintJob } from "./types";

export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API_URL + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = Array.isArray(body.message) ? body.message.join(" ") : body.message;
    throw new ApiError(res.status, message ?? `Request failed: ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const listJobs = () => request<PrintJob[]>("/jobs");
export const submitJob = (job: NewJob) =>
  request<PrintJob>("/jobs", { method: "POST", body: JSON.stringify(job) });
export const cancelJob = (id: number) => request<void>(`/jobs/${id}`, { method: "DELETE" });
