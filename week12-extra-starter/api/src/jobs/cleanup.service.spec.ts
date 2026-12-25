import { CleanupService } from './cleanup.service.js';
import { recordingStore, testOptions } from './testing.js';

describe('CleanupService', () => {
  // The test decides what time it is
  const now = new Date('2026-12-01T10:00:00.000Z');
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);

  function setup() {
    const { store, messages } = recordingStore();
    const { options } = testOptions({ keepFinishedMinutes: 2 });
    return { store, messages, cleanup: new CleanupService(store, options) };
  }

  it('removes jobs that finished more than 2 minutes ago, done or failed', () => {
    const { store, cleanup } = setup();
    const done = store.add('old-done.pdf', 1);
    store.update(done.id, { status: 'done', finishedAt: minutesAgo(5) });
    const failed = store.add('old-failed.pdf', 1);
    store.update(failed.id, { status: 'failed', finishedAt: minutesAgo(2) });
    expect(cleanup.removeFinished(now)).toBe(2);
    expect(store.all()).toEqual([]);
  });

  it('keeps recent, waiting and printing jobs', () => {
    const { store, cleanup } = setup();
    const recent = store.add('recent.pdf', 1);
    store.update(recent.id, { status: 'done', finishedAt: minutesAgo(1) });
    store.add('waiting.pdf', 1);
    const printing = store.add('printing.pdf', 1);
    store.update(printing.id, { status: 'printing' });
    expect(cleanup.removeFinished(now)).toBe(0);
    expect(store.all()).toHaveLength(3);
  });

  it('announces each removal, so the pages drop the job too', () => {
    const { store, messages, cleanup } = setup();
    const done = store.add('old.pdf', 1);
    store.update(done.id, { status: 'done', finishedAt: minutesAgo(10) });
    messages.length = 0;
    cleanup.removeFinished(now);
    expect(messages).toEqual([{ type: 'removed', data: { id: done.id } }]);
  });
});
