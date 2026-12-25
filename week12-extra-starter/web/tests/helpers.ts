import { vi } from "vitest";
import type { PrintJob } from "../src/types";

export function aJob(change: Partial<PrintJob> = {}): PrintJob {
  return {
    id: 1,
    fileName: "notes.pdf",
    pages: 4,
    printed: 0,
    status: "queued",
    attempts: 0,
    error: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    finishedAt: null,
    version: 1,
    ...change,
  };
}

// fetch() answers from a table: { "GET /jobs": [...] }. Unknown requests answer 404.
export function mockFetch(routes: Record<string, unknown>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${new URL(url).pathname}`;
    if (!(key in routes)) return new Response(JSON.stringify({ message: "Not found" }), { status: 404 });
    const body = routes[key];
    if (body instanceof Response) return body;
    return new Response(JSON.stringify(body), { status: key.startsWith("POST") ? 202 : 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// Waits for pending promises (a fetch, then the store update)
export const flush = () => new Promise(r => setTimeout(r, 0));
