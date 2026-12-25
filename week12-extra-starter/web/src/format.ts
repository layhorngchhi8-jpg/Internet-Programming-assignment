import type { PrintJob } from "./types";

// One line under the file name, saying what is happening to the job
export function statusText(job: PrintJob): string {
  switch (job.status) {
    case "queued":
      return "Waiting in the queue";
    case "printing":
      return `Printing page ${Math.min(job.printed + 1, job.pages)} of ${job.pages}`;
    case "retrying":
      return `${job.error ?? "Problem"}. Trying again soon (attempt ${job.attempts} failed)`;
    case "done":
      return `Printed ${job.pages} page(s)` + (job.attempts > 1 ? ` after ${job.attempts} attempts` : "");
    case "failed":
      return `Failed after ${job.attempts} attempts: ${job.error ?? "unknown error"}`;
  }
}
