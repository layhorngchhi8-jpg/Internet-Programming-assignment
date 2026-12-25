import { JobEvents } from './job-events.js';

describe('JobEvents', () => {
  it('stream() turns each message into a MessageEvent for @Sse()', () => {
    const events = new JobEvents();
    const received: unknown[] = [];
    const subscription = events.stream().subscribe((e) => received.push(e));
    events.publish({ type: 'removed', data: { id: 4 } });
    subscription.unsubscribe(); // the browser went away
    events.publish({ type: 'removed', data: { id: 5 } });
    expect(received).toEqual([{ type: 'removed', data: { id: 4 } }]);
  });
});
