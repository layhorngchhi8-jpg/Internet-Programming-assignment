import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useJobsStore } from "../src/stores/jobs";
import { aJob, mockFetch } from "./helpers";

beforeEach(() => setActivePinia(createPinia()));

describe("jobs store", () => {
  it("a newer version replaces the job, an older one is ignored", () => {
    const store = useJobsStore();
    expect(store.upsert(aJob({ version: 2, printed: 1 }))).toBe(true);
    expect(store.upsert(aJob({ version: 1, printed: 0 }))).toBe(false);
    expect(store.upsert(aJob({ version: 3, printed: 2 }))).toBe(true);
    expect(store.byId.get(1)?.printed).toBe(2);
  });

  it("lists the newest first and counts the waiting jobs", () => {
    const store = useJobsStore();
    store.upsert(aJob({ id: 1, status: "printing" }));
    store.upsert(aJob({ id: 2 }));
    store.upsert(aJob({ id: 3 }));
    expect(store.jobs.map(j => j.id)).toEqual([3, 2, 1]);
    expect(store.waiting).toBe(2);
  });

  it("load() takes the server's list, but keeps a newer copy from the stream", async () => {
    const store = useJobsStore();
    store.upsert(aJob({ id: 1, version: 5, printed: 3 })); // arrived over the stream
    store.upsert(aJob({ id: 9 })); // the server no longer has it
    mockFetch({ "GET /jobs": [aJob({ id: 2 }), aJob({ id: 1, version: 4, printed: 2 })] });
    await store.load();
    expect(store.jobs.map(j => [j.id, j.version])).toEqual([[2, 1], [1, 5]]);
  });

  it("load() keeps the error message when the API is down", async () => {
    const store = useJobsStore();
    mockFetch({});
    await store.load();
    expect(store.error).toBe("Not found");
  });

  it("submit() adds the queued job from the 202 answer", async () => {
    const store = useJobsStore();
    mockFetch({ "POST /jobs": aJob({ id: 7, fileName: "cv.pdf" }) });
    await store.submit({ fileName: "cv.pdf", pages: 4 });
    expect(store.byId.get(7)?.fileName).toBe("cv.pdf");
  });
});
