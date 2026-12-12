import { describe, expect, it, vi } from "vitest";
import { copyText } from "./copy-text";

describe("copyText", () => {
  it("uses the clipboard when it works", async () => {
    const fallback = vi.fn(() => true);
    expect(await copyText("caption", { write: async () => {}, fallback })).toBe(true);
    expect(fallback).not.toHaveBeenCalled();
  });

  it("falls back when the clipboard refuses (page not focused, no permission)", async () => {
    const fallback = vi.fn(() => true);
    const write = async () => {
      throw new DOMException("Document is not focused.", "NotAllowedError");
    };
    expect(await copyText("caption", { write, fallback })).toBe(true);
    expect(fallback).toHaveBeenCalledWith("caption");
  });

  it("says it failed, without throwing, when nothing can copy", async () => {
    const fallback = () => {
      throw new Error("no copy");
    };
    expect(await copyText("caption", { write: undefined, fallback })).toBe(false);
  });
});
