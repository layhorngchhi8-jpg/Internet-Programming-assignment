import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import JobForm from "../src/components/JobForm.vue";
import JobList from "../src/components/JobList.vue";
import { useJobsStore } from "../src/stores/jobs";
import { aJob, flush, mockFetch } from "./helpers";

beforeEach(() => setActivePinia(createPinia()));

describe("JobForm", () => {
  it("checks the input before it sends anything", async () => {
    const fetchMock = mockFetch({});
    const form = mount(JobForm);
    await form.find("form").trigger("submit");
    expect(form.find("[role=alert]").text()).toBe("Enter a file name.");
    await form.find("input[name=fileName]").setValue("notes.pdf");
    await form.find("input[name=pages]").setValue(60);
    await form.find("form").trigger("submit");
    expect(form.find("[role=alert]").text()).toContain("1 to 50");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the job, adds it to the store and clears the form", async () => {
    mockFetch({ "POST /jobs": aJob({ id: 4, fileName: "notes.pdf", pages: 3 }) });
    const form = mount(JobForm);
    await form.find("input[name=fileName]").setValue("notes.pdf");
    await form.find("input[name=pages]").setValue(3);
    await form.find("form").trigger("submit");
    await flush();
    expect(useJobsStore().byId.get(4)?.pages).toBe(3);
    expect((form.find("input[name=fileName]").element as HTMLInputElement).value).toBe("");
  });
});

describe("JobList", () => {
  it("shows the progress and the status of each job", () => {
    const list = mount(JobList, {
      props: { jobs: [aJob({ id: 2, status: "printing", printed: 1 }), aJob({ id: 1, status: "queued" })] },
    });
    const items = list.findAll("li");
    expect(items).toHaveLength(2);
    expect(items[0]!.find("progress").attributes("value")).toBe("1");
    expect(items[0]!.find(".status").text()).toBe("Printing page 2 of 4");
    // Only a queued job can be cancelled
    expect(items[0]!.find("button").exists()).toBe(false);
    expect(items[1]!.find("button").text()).toBe("Cancel");
  });

  it("asks to cancel a queued job", async () => {
    const list = mount(JobList, { props: { jobs: [aJob({ id: 1 })] } });
    await list.find("button").trigger("click");
    expect(list.emitted("cancel")).toEqual([[1]]);
  });

  it("says so when there are no jobs", () => {
    expect(mount(JobList, { props: { jobs: [] } }).text()).toContain("No print jobs");
  });
});
