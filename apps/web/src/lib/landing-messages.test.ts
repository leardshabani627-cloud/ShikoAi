import { describe, expect, it } from "vitest";
import { LANDING_EN } from "./landing-en";
import { LANDING_SQ } from "./landing-sq";

const textsOf = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(textsOf);
  if (value && typeof value === "object") return Object.values(value).flatMap(textsOf);
  return [];
};

describe("the front page texts", () => {
  it("have the same shape in Shqip and English, with no empty or unfinished text", () => {
    expect(LANDING_SQ.faq.items.length).toBe(LANDING_EN.faq.items.length);
    expect(textsOf(LANDING_SQ).length).toBe(textsOf(LANDING_EN).length);
    for (const text of [...textsOf(LANDING_SQ), ...textsOf(LANDING_EN)]) {
      expect(text.trim()).not.toBe("");
      expect(text).not.toMatch(/TODO/);
    }
  });

  it("carry the agreed headline", () => {
    expect(LANDING_EN.hero.title).toEqual(["FROM ONE IDEA", "TO A FINISHED VIDEO"]);
    expect(LANDING_SQ.hero.title).toEqual(["NGA NJË IDE", "TE NJË VIDEO E GATSHME"]);
  });
});
