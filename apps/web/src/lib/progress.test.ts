import { describe, expect, it } from "vitest";
import type { JobView, StepState, VisibleStep } from "./job-view";
import { secondsLeft, TYPICAL_SECONDS } from "./progress";

const START = Date.parse("2026-12-11T10:00:00Z");
const ORDER: VisibleStep[] = ["facts", "script", "voice", "scenes", "check", "render"];

function jobAt(doing: VisibleStep | "done", startedSecondsAgo = 0): JobView {
  const at = doing === "done" ? ORDER.length : ORDER.indexOf(doing);
  const steps = ORDER.map((id, index): { id: VisibleStep; state: StepState } => ({ id, state: index < at ? "done" : index === at ? "doing" : "todo" }));
  return {
    id: "job",
    status: doing === "done" ? "done" : "writing",
    steps,
    queuedAt: new Date(START).toISOString(),
    stepStartedAt: new Date(START - startedSecondsAgo * 1000).toISOString(),
    prompt: "p",
  };
}

describe("secondsLeft", () => {
  it("is the typical time of the steps still to come, less what the running step has used", () => {
    const left = secondsLeft(jobAt("check", 20), START);
    expect(left).toBe(TYPICAL_SECONDS.check - 20 + TYPICAL_SECONDS.render);
  });

  it("keeps a little time for a step that runs longer than usual, and is 0 when done", () => {
    expect(secondsLeft(jobAt("render", 500), START)).toBe(Math.round(TYPICAL_SECONDS.render * 0.1));
    expect(secondsLeft(jobAt("done"), START)).toBe(0);
  });
});
