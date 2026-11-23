import { describe, expect, it } from "vitest";
import { collectFindings } from "./scene-check";

describe("collectFindings", () => {
  it("finds findings at any depth of a check report and ignores everything else", () => {
    const report = {
      ok: true,
      lint: { findings: [{ severity: "warning", rule: "timeline_track_too_dense", message: "5 clips" }] },
      layout: {
        samples: 12,
        issues: [{ level: "error", code: "text_overflow", message: "#name-text overflows", time: 3 }],
      },
      contrast: { items: [{ severity: "info", rule: "audio_none" }, { severity: "loud", rule: "x" }] },
    };

    expect(collectFindings(report)).toEqual([
      { rule: "timeline_track_too_dense", severity: "warning", message: "5 clips" },
      { rule: "text_overflow", severity: "error", message: "#name-text overflows" },
      { rule: "audio_none", severity: "info", message: "" },
    ]);
  });
});
