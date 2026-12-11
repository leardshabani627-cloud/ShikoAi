import { describe, expect, it } from "vitest";
import { heardWords, joinSpoken, speechLanguage } from "./spoken-prompt";

describe("joinSpoken", () => {
  it("uses the spoken words alone when nothing was typed", () => {
    expect(joinSpoken("", " a video about Rome ", 500)).toBe("a video about Rome");
  });

  it("adds the spoken words after the typed text with one space", () => {
    expect(joinSpoken("History:", "the fall of Rome", 500)).toBe("History: the fall of Rome");
    expect(joinSpoken("Rome ", "fell", 500)).toBe("Rome fell");
  });

  it("keeps the typed text while nothing is heard yet", () => {
    expect(joinSpoken("abc", "", 500)).toBe("abc");
  });

  it("cuts the text at the letter limit", () => {
    expect(joinSpoken("abcd", "efgh", 6)).toBe("abcd e");
  });
});

describe("speechLanguage", () => {
  it("listens for Albanian in Shqip and English in English", () => {
    expect(speechLanguage("sq")).toBe("sq-AL");
    expect(speechLanguage("en")).toBe("en-US");
  });
});

describe("heardWords", () => {
  it("joins every result's best guess, finished or not, with single spaces", () => {
    const results = [[{ transcript: "a video about" }], [{ transcript: " the fall  of Rome" }], []];
    expect(heardWords(results)).toBe("a video about the fall of Rome");
  });
});
