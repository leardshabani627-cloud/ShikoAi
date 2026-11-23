import { describe, expect, it } from "vitest";
import { buildRenderArgs } from "./render";

describe("buildRenderArgs", () => {
  it("renders the scene folder to the output file, strict, at 'looks' quality by default", () => {
    expect(buildRenderArgs("/scenes/clean", "/out/a.mp4", {})).toEqual([
      "render",
      "/scenes/clean",
      "--output",
      "/out/a.mp4",
      "--quality",
      "looks",
      "--strict",
    ]);
  });

  it("passes variables as a file and makes unknown keys an error", () => {
    const args = buildRenderArgs("/s", "/o.mp4", { variablesFile: "/tmp/v.json" });

    expect(args).toContain("--variables-file");
    expect(args[args.indexOf("--variables-file") + 1]).toBe("/tmp/v.json");
    expect(args).toContain("--strict-variables");
  });

  it("honours quality and quiet", () => {
    const args = buildRenderArgs("/s", "/o.mp4", { quality: "draft", quiet: true });

    expect(args[args.indexOf("--quality") + 1]).toBe("draft");
    expect(args).toContain("--quiet");
  });
});
