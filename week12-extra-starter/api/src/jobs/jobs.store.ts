import { Injectable } from '@nestjs/common';
import { JobEvents } from './job-events.js';
import type { PrintJob } from './print-job.js';

type Change = Partial<Omit<PrintJob, 'id' | 'version' | 'createdAt'>>;

// All jobs, in memory. Every change goes through add, update or remove,
// and every change is announced, so no browser misses one.
@Injectable()
export class JobsStore {
  private readonly jobs = new Map<number, PrintJob>();
  private nextId = 1;

  constructor(private readonly events: JobEvents) {}

  add(fileName: string, pages: number, now = new Date()): PrintJob {
    const job: PrintJob = {
      id: this.nextId++,
      fileName,
      pages,
      printed: 0,
      status: 'queued',
      attempts: 0,
      error: null,
      createdAt: now,
      finishedAt: null,
      version: 1,
    };
    this.jobs.set(job.id, job);
    this.announce(job);
    return job;
  }

  // Newest first, as the page shows them
  all(): PrintJob[] {
    return [...this.jobs.values()].sort((a, b) => b.id - a.id);
  }

  get(id: number): PrintJob | undefined {
    return this.jobs.get(id);
  }

  // The oldest job that is still waiting (first in, first out)
  nextQueued(): PrintJob | undefined {
    return [...this.jobs.values()].find((j) => j.status === 'queued');
  }

  update(id: number, change: Change): PrintJob {
    const job = this.jobs.get(id);
    if (!job) throw new Error(`No job ${id}`);
    Object.assign(job, change);
    job.version++;
    this.announce(job);
    return job;
  }

  remove(id: number): boolean {
    const removed = this.jobs.delete(id);
    if (removed) this.events.publish({ type: 'removed', data: { id } });
    return removed;
  }

  // A copy: the job keeps changing after the message is sent
  private announce(job: PrintJob): void {
    this.events.publish({ type: 'job', data: { ...job } });
  }
}
