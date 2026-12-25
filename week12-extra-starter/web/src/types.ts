// The same shape as PrintJob in the API (dates arrive as strings in JSON)
export type JobStatus = "queued" | "printing" | "retrying" | "done" | "failed";

export interface PrintJob {
  id: number;
  fileName: string;
  pages: number;
  printed: number;
  status: JobStatus;
  attempts: number;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
  version: number;
}

export interface NewJob {
  fileName: string;
  pages: number;
}
