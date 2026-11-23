import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hasLinkedStylesheets, inlineStylesheets } from "./stylesheet-inline";

const styleDir = mkdtempSync(path.join(tmpdir(), "shikoai-inline-"));
writeFileSync(path.join(styleDir, "theme.css"), ':root { --font-display: "League Gothic", sans-serif; }');

describe("inlineStylesheets", () => {
  it("swaps a linked sheet for an inline style block with its contents", async () => {
    const html = await inlineStylesheets('<head><link rel="stylesheet" href="theme.css" /></head>', styleDir);

    expect(hasLinkedStylesheets(html)).toBe(false);
    expect(html).toContain('<style data-source="theme.css">');
    expect(html).toContain('"League Gothic"');
  });

  it("only reads files inside the style folder", async () => {
    for (const href of ["https://cdn.example.com/x.css", "/etc/x.css", "../x.css"]) {
      await expect(inlineStylesheets(`<link rel="stylesheet" href="${href}" />`, styleDir)).rejects.toThrow(
        /must be a file in the style folder/,
      );
    }
  });
});
