// The imports you need for the TODOs are already here.
import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Res,
  Sse,
  type MessageEvent,
} from '@nestjs/common';
import type { Response } from 'express';
import type { Observable } from 'rxjs';
import { CreateJobDto } from './dto/create-job.dto.js';
import { JobEvents } from './job-events.js';
import { JobsStore } from './jobs.store.js';
import { PrintWorker } from './print-worker.js';
import type { PrintJob } from './print-job.js';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly store: JobsStore,
    private readonly worker: PrintWorker,
    private readonly events: JobEvents,
  ) {}

  @Get()
  list(): PrintJob[] {
    return this.store.all();
  }

  @Sse('stream')
  stream(): Observable<MessageEvent> {
    return this.events.stream();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): PrintJob {
    const job = this.store.get(id);
    if (!job) throw new NotFoundException(`No print job ${id}`);
    return job;
  }

  @Post()
  @HttpCode(202)
  create(
    @Body() dto: CreateJobDto,
    @Res({ passthrough: true }) res: Response,
  ): PrintJob {
    const job = this.store.add(dto.fileName, dto.pages);
    const queuedCopy = { ...job };
    res.location(`/jobs/${job.id}`);
    this.worker.wake();
    return queuedCopy;
  }

  @Delete(':id')
  @HttpCode(204)
  cancel(@Param('id', ParseIntPipe) id: number): void {
    const job = this.store.get(id);
    if (!job) throw new NotFoundException(`No print job ${id}`);
    if (job.status !== 'queued') {
      throw new ConflictException(`Job ${id} has already started or finished`);
    }
    this.store.remove(id);
  }
}
