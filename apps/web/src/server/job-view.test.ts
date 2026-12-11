import type { VideoJob } from "@shikoai/core";
import { describe, expect, it } from "vitest";
import { stepStates } from "../lib/job-view";
import { toJobView } from "./job-view";

const states = (status: Parameters<typeof stepStates>[0], failedAt?: Parameters<typeof stepStates>[1]) => stepStates(status, failedAt).map((s) => s.state).join(" ");

describe("job view", () => {
  it("shows designing, directing and building all as Scenes", () => {
    expect(states("designing")).toBe("done done done doing todo todo");
    expect(states("failed", "designing")).toBe("done done done todo todo todo");
    expect(states("directing")).toBe("done done done doing todo todo");
    expect(states("building")).toBe("done done done doing todo todo");
    expect(states("queued")).toBe("todo todo todo todo todo todo");
    expect(states("done")).toBe("done done done done done done");
    expect(states("failed", "voicing")).toBe("done done todo todo todo todo");
  });

  it("keeps a refusal's reason for the page", () => {
    const job: VideoJob = {
      id: "5b6f2c1e-8a3d-4f7b-9c2e-1d4a6b8c0e2f",
      status: "failed",
      createdAt: "2026-12-09T10:00:00.000Z",
      request: { prompt: "something bad", seconds: 30 },
      error: { step: "researching", code: "REFUSED", message: "ShikoAi doesn't make gore." },
      events: [],
    };
    expect(toJobView(job).error).toEqual({ code: "REFUSED", detail: "ShikoAi doesn't make gore." });
  });
});
