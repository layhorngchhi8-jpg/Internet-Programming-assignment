export type JobStatus = 'queued' | 'printing' | 'retrying' | 'done' | 'failed';

// One print job. The API keeps the jobs in memory: a restart forgets them.
export interface PrintJob {
  id: number;
  fileName: string;
  pages: number;
  printed: number; // pages printed so far
  status: JobStatus;
  attempts: number; // how many times printing was started
  error: string | null; // the last problem, e.g. "Paper jam on page 3"
  createdAt: Date;
  finishedAt: Date | null; // when it became done or failed
  version: number; // +1 on every change, so a browser can ignore an older copy
}

// What the SSE stream sends. `type` becomes the "event:" line.
export type JobMessage =
  { type: 'job'; data: PrintJob } | { type: 'removed'; data: { id: number } };

export const FINISHED: JobStatus[] = ['done', 'failed'];
