import { describe, expect, it } from "vitest";
import { parseFfprobeOutput } from "./video-probe";

describe("parseFfprobeOutput", () => {
  it("reads size, duration and frame rate", () => {
    const json = JSON.stringify({
      streams: [{ width: 1080, height: 1920, r_frame_rate: "30/1" }],
      format: { duration: "12.000000" },
    });

    expect(parseFfprobeOutput(json)).toEqual({
      width: 1080,
      height: 1920,
      durationSeconds: 12,
      fps: 30,
    });
  });

  it("handles fractional frame rates", () => {
    const json = JSON.stringify({
      streams: [{ width: 1080, height: 1920, r_frame_rate: "30000/1001" }],
      format: { duration: "12.012" },
    });

    expect(parseFfprobeOutput(json).fps).toBeCloseTo(29.97, 2);
  });

  it("throws when there is no video stream", () => {
    const json = JSON.stringify({ streams: [], format: { duration: "12" } });

    expect(() => parseFfprobeOutput(json)).toThrow();
  });
});
