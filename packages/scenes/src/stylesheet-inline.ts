import { readFile } from "node:fs/promises";
import path from "node:path";

const LINKED_STYLESHEET = /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g;

/**
 * Replaces every `<link rel="stylesheet" href="x.css">` with an inline `<style>` holding that
 * file from the style folder. `aliases` maps a linked name to the file to use instead
 * (e.g. "format.css" → "square.css").
 *
 * HyperFrames only reads font families from inline `<style>` blocks when it decides which fonts
 * to embed: fonts named only in a linked sheet are silently replaced by a system font. Styles keep
 * their CSS in separate files for editing; the built scene gets it inline.
 */
export async function inlineStylesheets(
  html: string,
  styleDir: string,
  aliases: Readonly<Record<string, string>> = {},
): Promise<string> {
  const links = [...html.matchAll(LINKED_STYLESHEET)];
  let inlined = html;

  for (const [tag, href = ""] of links) {
    const file = aliases[href] ?? href;
    const css = await readFile(resolveInsideStyle(styleDir, file), "utf8");
    if (/<\/style/i.test(css)) throw new Error(`${file} must not contain "</style"`);
    inlined = inlined.replace(tag, () => `<style data-source="${file}">\n${css}\n    </style>`);
  }
  return inlined;
}

function resolveInsideStyle(styleDir: string, href: string): string {
  if (/^[a-z]+:|^\/|\.\./i.test(href)) throw new Error(`Stylesheet must be a file in the style folder: ${href}`);
  return path.join(styleDir, href);
}

/** True when the HTML still links a stylesheet instead of inlining it. */
export function hasLinkedStylesheets(html: string): boolean {
  return new RegExp(LINKED_STYLESHEET.source).test(html);
}
