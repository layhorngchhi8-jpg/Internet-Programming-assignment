import { PrintWorker } from './print-worker.js';
import { FakePrinter, recordingStore, testOptions } from './testing.js';
import type { Printer } from './printer.js';

function setup(jams: number[] = [], maxAttempts = 3) {
  const { store, messages } = recordingStore();
  const printer = new FakePrinter(jams);
  const { options, waits } = testOptions({ maxAttempts });
  const worker = new PrintWorker(store, printer as unknown as Printer, options);
  return { store, messages, printer, waits, worker };
}

describe('PrintWorker', () => {
  it('prints every page, then marks the job done', async () => {
    const { store, printer, worker } = setup();
    const job = store.add('notes.pdf', 3);
    await worker.drain();
    expect(printer.printedPages).toEqual([
      'notes.pdf:1',
      'notes.pdf:2',
      'notes.pdf:3',
    ]);
    expect(store.get(job.id)).toMatchObject({
      status: 'done',
      printed: 3,
      attempts: 1,
      error: null,
    });
    expect(store.get(job.id)?.finishedAt).toBeInstanceOf(Date);
  });

  it('announces each step: printing, every page, done', async () => {
    const { store, messages, worker } = setup();
    store.add('notes.pdf', 2);
    messages.length = 0;
    await worker.drain();
    const steps = messages.map((m) =>
      m.type === 'job' ? `${m.data.status}:${m.data.printed}` : m.type,
    );
    expect(steps).toEqual(['printing:0', 'printing:1', 'printing:2', 'done:2']);
  });

  it('prints the jobs one at a time, oldest first', async () => {
    const { store, printer, worker } = setup();
    store.add('a.pdf', 2);
    store.add('b.pdf', 1);
    await worker.drain();
    expect(printer.printedPages).toEqual(['a.pdf:1', 'a.pdf:2', 'b.pdf:1']);
  });

  it('a second drain while one is running does nothing', async () => {
    const { store, printer, worker } = setup();
    store.add('a.pdf', 2);
    await Promise.all([worker.drain(), worker.drain()]);
    expect(printer.printedPages).toEqual(['a.pdf:1', 'a.pdf:2']);
  });

  it('after a paper jam, waits and goes on from the page that jammed', async () => {
    const { store, printer, waits, worker } = setup([2]);
    const job = store.add('notes.pdf', 3);
    await worker.drain();
    expect(printer.printedPages).toEqual([
      'notes.pdf:1',
      'notes.pdf:2',
      'notes.pdf:3',
    ]);
    expect(waits).toEqual([1000]);
    expect(store.get(job.id)).toMatchObject({
      status: 'done',
      attempts: 2,
      error: null,
    });
  });

  it('shows "retrying" with the reason while it waits', async () => {
    const { store, messages, worker } = setup([1]);
    store.add('notes.pdf', 1);
    await worker.drain();
    const retrying = messages.find(
      (m) => m.type === 'job' && m.data.status === 'retrying',
    );
    expect(retrying?.data).toMatchObject({
      error: 'Paper jam on page 1',
      attempts: 1,
    });
  });

  it('waits twice as long after each jam (exponential backoff)', async () => {
    const { store, waits, worker } = setup([1, 1], 3);
    const job = store.add('notes.pdf', 1);
    await worker.drain();
    expect(waits).toEqual([1000, 2000]);
    expect(store.get(job.id)?.status).toBe('done');
  });

  it('fails after maxAttempts jams, and goes on with the next job', async () => {
    const { store, printer, waits, worker } = setup([1, 1, 1], 3);
    const bad = store.add('bad.pdf', 1);
    store.add('next.pdf', 1);
    await worker.drain();
    expect(store.get(bad.id)).toMatchObject({
      status: 'failed',
      attempts: 3,
      error: 'Paper jam on page 1',
    });
    expect(store.get(bad.id)?.finishedAt).toBeInstanceOf(Date);
    expect(waits).toEqual([1000, 2000]); // no wait after the last attempt
    expect(printer.printedPages).toEqual(['next.pdf:1']);
  });
});
