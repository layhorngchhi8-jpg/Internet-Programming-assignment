import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { startLive, type LiveSource } from "../src/live";
import { useJobsStore } from "../src/stores/jobs";
import { aJob, flush, mockFetch } from "./helpers";

// A fake EventSource: the test plays the server with emit()
class FakeEventSource implements LiveSource {
  listeners = new Map<string, ((e: Event) => void)[]>();
  closed = false;
  constructor(public url: string) {}
  addEventListener(type: string, listener: unknown) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener as (e: Event) => void]);
  }
  close() {
    this.closed = true;
  }
  // A named message, as the API sends it: event: <type>, data: <JSON>
  emit(type: string, data?: unknown) {
    const event = data === undefined ? new Event(type) : new MessageEvent(type, { data: JSON.stringify(data) });
    this.listeners.get(type)?.forEach(l => l(event));
  }
}

let source: FakeEventSource;
function start() {
  return startLive(url => (source = new FakeEventSource(url)));
}

beforeEach(() => {
  setActivePinia(createPinia());
  mockFetch({ "GET /jobs": [] });
});

describe("live updates (Server-Sent Events)", () => {
  it("opens the stream of the API", () => {
    start();
    expect(source.url).toBe("http://localhost:3000/jobs/stream");
  });

  it("a 'job' message adds or updates the job", () => {
    start();
    const store = useJobsStore();
    source.emit("job", aJob({ id: 3, status: "queued", version: 1 }));
    source.emit("job", aJob({ id: 3, status: "printing", printed: 2, version: 4 }));
    expect(store.byId.get(3)).toMatchObject({ status: "printing", printed: 2 });
  });

  it("a 'removed' message drops the job", () => {
    start();
    const store = useJobsStore();
    store.upsert(aJob({ id: 3 }));
    store.upsert(aJob({ id: 4 }));
    source.emit("removed", { id: 3 });
    expect(store.jobs.map(j => j.id)).toEqual([4]);
  });

  it("when the stream opens, the status is live and the list is loaded", async () => {
    const fetchMock = mockFetch({ "GET /jobs": [aJob({ id: 5 })] });
    const live = start();
    expect(live.status.value).toBe("connecting");
    expect(fetchMock).not.toHaveBeenCalled();
    source.emit("open");
    expect(live.status.value).toBe("live");
    await flush();
    expect(useJobsStore().jobs.map(j => j.id)).toEqual([5]);
  });

  it("an error shows 'reconnecting'; opening again reloads the list", async () => {
    const fetchMock = mockFetch({ "GET /jobs": [] });
    const live = start();
    source.emit("open");
    source.emit("error");
    expect(live.status.value).toBe("reconnecting");
    source.emit("open");
    expect(live.status.value).toBe("live");
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stop() closes the stream", () => {
    const live = start();
    live.stop();
    expect(source.closed).toBe(true);
  });
});
