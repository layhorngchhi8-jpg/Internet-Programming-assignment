import { Module } from '@nestjs/common';
import { CleanupService } from './cleanup.service.js';
import { JobEvents } from './job-events.js';
import { JobsController } from './jobs.controller.js';
import { JobsStore } from './jobs.store.js';
import { printOptionsProvider } from './print-options.js';
import { PrintWorker } from './print-worker.js';
import { Printer } from './printer.js';

@Module({
  controllers: [JobsController],
  providers: [
    printOptionsProvider,
    JobEvents,
    JobsStore,
    Printer,
    PrintWorker,
    CleanupService,
  ],
})
export class JobsModule {}
