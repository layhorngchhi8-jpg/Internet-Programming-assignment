import { recordingStore } from './testing.js';

describe('JobsStore', () => {
  it('a new job waits in the queue, and is announced', () => {
    const { store, messages } = recordingStore();
    const job = store.add('notes.pdf', 4);
    expect(job).toMatchObject({
      id: 1,
      status: 'queued',
      printed: 0,
      attempts: 0,
      version: 1,
    });
    expect(messages).toEqual([{ type: 'job', data: job }]);
  });

  it('every update adds 1 to the version and is announced with a copy', () => {
    const { store, messages } = recordingStore();
    const job = store.add('notes.pdf', 4);
    store.update(job.id, { status: 'printing' });
    store.update(job.id, { printed: 1 });
    expect(messages.map((m) => m.type === 'job' && m.data.version)).toEqual([
      1, 2, 3,
    ]);
    // The message sent first still says what was true then
    expect(messages[1]?.data).toMatchObject({ status: 'printing', printed: 0 });
  });

  it('nextQueued is the oldest queued job', () => {
    const { store } = recordingStore();
    const a = store.add('a.pdf', 1);
    const b = store.add('b.pdf', 1);
    store.update(a.id, { status: 'printing' });
    expect(store.nextQueued()?.id).toBe(b.id);
  });

  it('lists the newest job first', () => {
    const { store } = recordingStore();
    store.add('a.pdf', 1);
    store.add('b.pdf', 1);
    expect(store.all().map((j) => j.fileName)).toEqual(['b.pdf', 'a.pdf']);
  });
});
