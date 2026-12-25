import { Inject, Injectable } from '@nestjs/common';
import { PRINT_OPTIONS, type PrintOptions } from './print-options.js';
import type { PrintJob } from './print-job.js';

export class PaperJamError extends Error {
  constructor(page: number) {
    super(`Paper jam on page ${page}`);
    this.name = 'PaperJamError';
  }
}

// A pretend printer: slow, and sometimes the paper jams.
// It stands for any slow, unreliable work: sending email, calling a payment
// service, resizing pictures, building a PDF report.
@Injectable()
export class Printer {
  constructor(@Inject(PRINT_OPTIONS) private readonly options: PrintOptions) {}

  async printPage(_job: PrintJob, page: number): Promise<void> {
    await this.options.sleep(this.options.pageMs);
    if (Math.random() < this.options.jamRate) throw new PaperJamError(page);
  }
}
