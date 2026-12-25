import { JobEvents } from './job-events.js';
import { JobsStore } from './jobs.store.js';
import type { JobMessage, PrintJob } from './print-job.js';
import type { PrintOptions } from './print-options.js';
import { PaperJamError, type Printer } from './printer.js';

// Helpers for the unit tests: no Nest, no timers, no randomness.

// A store whose announcements are recorded in `messages`
export function recordingStore() {
  const events = new JobEvents();
  const messages: JobMessage[] = [];
  const publish = events.publish.bind(events);
  events.publish = (m) => {
    messages.push(m);
    publish(m);
  };
  return { store: new JobsStore(events), messages };
}

// Options for tests. sleep() returns at once and remembers how long it was asked to wait.
export function testOptions(change: Partial<PrintOptions> = {}) {
  const waits: number[] = [];
  const options: PrintOptions = {
    pageMs: 0,
    jamRate: 0,
    retryMs: 1000,
    maxAttempts: 3,
    keepFinishedMinutes: 2,
    sleep: (ms) => {
      waits.push(ms);
      return Promise.resolve();
    },
    ...change,
  };
  return { options, waits };
}

// A printer that jams exactly where the test says: jams = [3, 3] jams twice on page 3
export class FakePrinter implements Pick<Printer, 'printPage'> {
  printedPages: string[] = [];
  constructor(private readonly jams: number[] = []) {}

  printPage(job: PrintJob, page: number): Promise<void> {
    const i = this.jams.indexOf(page);
    if (i >= 0) {
      this.jams.splice(i, 1);
      return Promise.reject(new PaperJamError(page));
    }
    this.printedPages.push(`${job.fileName}:${page}`);
    return Promise.resolve();
  }
}
