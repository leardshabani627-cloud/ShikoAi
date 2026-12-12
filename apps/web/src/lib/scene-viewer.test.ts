import { describe, expect, it } from "vitest";
import { nextScene, shownScene } from "./scene-viewer";

describe("nextScene", () => {
  it("steps forward and back, and wraps around at both ends", () => {
    expect(nextScene(0, 6, 1)).toBe(1);
    expect(nextScene(5, 6, 1)).toBe(0);
    expect(nextScene(0, 6, -1)).toBe(5);
  });
});

describe("shownScene", () => {
  it("is closed with no scene picked or no scenes", () => {
    expect(shownScene(undefined, 6)).toBeUndefined();
    expect(shownScene(2, 0)).toBeUndefined();
  });

  it("stays on the last scene when a new check round has fewer stills", () => {
    expect(shownScene(5, 3)).toBe(2);
    expect(shownScene(1, 3)).toBe(1);
  });
});
