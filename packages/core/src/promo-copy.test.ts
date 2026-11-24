import { describe, expect, it } from "vitest";
import { countWords, PromoCopySchema } from "./promo-copy";

const copy = {
  slogan: "Hapi yt i lehtë çdo ditë",
  shortDescription: "Atlete të buta për ecje të gjata nëpër qytet.",
  styleId: "clean",
  brandColor: "#C8B89A",
};

const issuesOf = (input: unknown) => {
  const result = PromoCopySchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
};

describe("countWords", () => {
  it("counts runs of non-space characters", () => {
    expect(countWords("  Hapi   yt i lehtë ")).toBe(4);
    expect(countWords("")).toBe(0);
  });
});

describe("PromoCopySchema", () => {
  it("accepts copy within the limits and tidies whitespace", () => {
    const parsed = PromoCopySchema.parse({ ...copy, slogan: "  Hapi yt\n i lehtë " });
    expect(parsed.slogan).toBe("Hapi yt i lehtë");
  });

  it("refuses a slogan over 6 words and a description over 12, saying how many there were", () => {
    expect(issuesOf({ ...copy, slogan: "një dy tre katër pesë gjashtë shtatë" })).toEqual([
      "slogan: At most 6 words (got 7)",
    ]);
    expect(issuesOf({ ...copy, shortDescription: Array(13).fill("fjalë").join(" ") })).toEqual([
      "shortDescription: At most 12 words (got 13)",
    ]);
  });

  it("refuses empty text, an unknown style and a colour that is not #RRGGBB", () => {
    expect(issuesOf({ ...copy, slogan: "   " })).toHaveLength(1);
    expect(issuesOf({ ...copy, styleId: "neon" })).toHaveLength(1);
    expect(issuesOf({ ...copy, brandColor: "beige" })).toHaveLength(1);
  });
});
