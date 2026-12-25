import { describe, expect, it } from "vitest";
import { statusText } from "../src/format";
import { aJob } from "./helpers";

describe("statusText", () => {
  it.each([
    [aJob({ status: "queued" }), "Waiting in the queue"],
    [aJob({ status: "printing", printed: 1 }), "Printing page 2 of 4"],
    [aJob({ status: "printing", printed: 4 }), "Printing page 4 of 4"],
    [aJob({ status: "retrying", attempts: 1, error: "Paper jam on page 2" }), "Paper jam on page 2. Trying again soon (attempt 1 failed)"],
    [aJob({ status: "done", printed: 4, attempts: 1 }), "Printed 4 page(s)"],
    [aJob({ status: "done", printed: 4, attempts: 2 }), "Printed 4 page(s) after 2 attempts"],
    [aJob({ status: "failed", attempts: 3, error: "Paper jam on page 2" }), "Failed after 3 attempts: Paper jam on page 2"],
  ])("%#: %s", (job, text) => {
    expect(statusText(job)).toBe(text);
  });
});
