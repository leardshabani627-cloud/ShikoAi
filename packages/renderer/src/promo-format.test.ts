import { describe, expect, it } from "vitest";
import { assertPromoFormat, findPromoFormatProblems } from "./promo-format";

const goodVideo = { width: 1080, height: 1920, durationSeconds: 12.033, fps: 30 };

describe("findPromoFormatProblems", () => {
  it("accepts a 1080x1920, 12 s video", () => {
    expect(findPromoFormatProblems(goodVideo)).toEqual([]);
  });

  it("flags a landscape frame", () => {
    const problems = findPromoFormatProblems({ ...goodVideo, width: 1920, height: 1080 });

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("1920x1080");
  });

  it("flags videos shorter than 10 s or longer than 15 s", () => {
    expect(findPromoFormatProblems({ ...goodVideo, durationSeconds: 6 })).toHaveLength(1);
    expect(findPromoFormatProblems({ ...goodVideo, durationSeconds: 20 })).toHaveLength(1);
  });

  it("allows a frame or two of container slack at the edges", () => {
    expect(findPromoFormatProblems({ ...goodVideo, durationSeconds: 15.05 })).toEqual([]);
  });
});

describe("assertPromoFormat", () => {
  it("throws with every problem in the message", () => {
    const bad = { width: 720, height: 1280, durationSeconds: 30, fps: 30 };

    expect(() => assertPromoFormat(bad)).toThrow(/720x1280.*30\.00 s/);
  });
});
