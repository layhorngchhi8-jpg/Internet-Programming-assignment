import { Injectable, type MessageEvent } from '@nestjs/common';
import { Observable, Subject, map } from 'rxjs';
import type { JobMessage } from './print-job.js';

// The announcements: the store publishes every change here,
// and every open SSE connection receives them.
@Injectable()
export class JobEvents {
  private readonly messages = new Subject<JobMessage>();

  publish(message: JobMessage): void {
    this.messages.next(message);
  }

  // One Observable per browser. Nest writes each value as one SSE message:
  //   event: job
  //   data: {"id":1,"status":"printing",...}
  // and ends the Observable when the browser goes away.
  stream(): Observable<MessageEvent> {
    return this.messages.pipe(
      map(({ type, data }): MessageEvent => ({ type, data })),
    );
  }
}
