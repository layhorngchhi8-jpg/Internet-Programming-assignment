import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/setup.js';
import { CleanupService } from '../src/jobs/cleanup.service.js';

interface SseMessage {
  event: string;
  data: any;
}

// The SSE side: a real port and a real streaming response, read like EventSource does
describe('Live stream (e2e)', () => {
  let app: INestApplication;
  let url: string;
  const streams: AbortController[] = [];

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    url = (await app.getUrl()).replace('[::1]', 'localhost');
  });
  afterEach(async () => {
    streams.splice(0).forEach((s) => s.abort());
    await app.close();
  });

  // Opens GET /jobs/stream and returns the response and a reader of whole messages
  async function openStream() {
    const abort = new AbortController();
    streams.push(abort);
    const res = await fetch(`${url}/jobs/stream`, {
      headers: { Accept: 'text/event-stream', Origin: 'http://localhost:5173' },
      signal: abort.signal,
    });
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    // The next messages, until `until` returns true (or 2 seconds pass)
    async function read(
      until: (all: SseMessage[]) => boolean,
    ): Promise<SseMessage[]> {
      const messages: SseMessage[] = [];
      const deadline = Date.now() + 2000;
      while (!until(messages)) {
        if (Date.now() > deadline)
          throw new Error(`stream stopped after ${JSON.stringify(messages)}`);
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        // A message ends with an empty line
        let end: number;
        while ((end = buffer.indexOf('\n\n')) >= 0) {
          const block = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          const line = (name: string) =>
            block
              .split('\n')
              .find((l) => l.startsWith(`${name}:`))
              ?.slice(name.length + 1)
              .trim();
          const data = line('data');
          if (data !== undefined)
            messages.push({
              event: line('event') ?? 'message',
              data: JSON.parse(data),
            });
        }
      }
      return messages;
    }
    return { res, read };
  }

  const post = (body: object) =>
    fetch(`${url}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('is an event stream the Vue app may read (CORS)', async () => {
    const { res } = await openStream();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^text\/event-stream/);
    expect(res.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:5173',
    );
  });

  it('sends every step of a job as an "event: job" message', async () => {
    const { read } = await openStream();
    await post({ fileName: 'notes.pdf', pages: 2 });
    const messages = await read((all) =>
      all.some((m) => m.data.status === 'done'),
    );
    expect(messages.every((m) => m.event === 'job')).toBe(true);
    expect(messages.map((m) => `${m.data.status}:${m.data.printed}`)).toEqual([
      'queued:0',
      'printing:0',
      'printing:1',
      'printing:2',
      'done:2',
    ]);
    // Each message is newer than the one before it
    const versions = messages.map((m) => m.data.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
  });

  it('every open browser gets the same messages', async () => {
    const a = await openStream();
    const b = await openStream();
    await post({ fileName: 'notes.pdf', pages: 1 });
    const done = (all: SseMessage[]) =>
      all.some((m) => m.data.status === 'done');
    const [fromA, fromB] = await Promise.all([a.read(done), b.read(done)]);
    expect(fromA.length).toBeGreaterThan(0);
    expect(fromA).toEqual(fromB);
  });

  it('the cleanup job announces "removed"', async () => {
    const { read } = await openStream();
    await post({ fileName: 'notes.pdf', pages: 1 });
    await read((all) => all.some((m) => m.data.status === 'done'));
    // Pretend it is 3 minutes later
    app.get(CleanupService).removeFinished(new Date(Date.now() + 3 * 60_000));
    const [removed] = await read((all) => all.length === 1);
    expect(removed).toEqual({ event: 'removed', data: { id: 1 } });
  });
});
