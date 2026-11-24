import { charAdvanceEm, type FontFaceId } from "./font-metrics";

/**
 * A text area in a style layout, in px on the canvas. The box is the space the text may use,
 * padding included: tests check it lies inside the platform safe area, and the template draws
 * the text at exactly this box (CSS variables generated from it).
 */
export interface TextBox {
  x: number;
  y: number;
  widthPx: number;
  heightPx: number;
  /** The face the template sets this text in. */
  font: FontFaceId;
  /** Candidate font sizes, largest first. The first one that fits wins. */
  fontSizesPx: readonly number[];
  lineHeight: number;
  /** The CSS letter-spacing of the text, in em (e.g. -0.025). */
  letterSpacingEm?: number;
  /** The template shows this text with `text-transform: uppercase`. */
  uppercase?: boolean;
  /** Hard line limit (e.g. 1 for a price). */
  maxLines?: number;
  /** Space above and below the lines, in em, so tall glyphs aren't clipped. Default 0.1. */
  padEm?: number;
  /** Space left and right inside a pill or tag, in px. Default 0. */
  padXPx?: number;
  /** Where the lines sit when they don't fill the box. Default "top". */
  anchor?: "top" | "bottom";
  align?: "left" | "center";
}

export interface FittedText {
  /** The text to show: the input, or a shortened version ending in "…". */
  text: string;
  fontSizePx: number;
  /** Lines the box allows at this size (for CSS clamping). */
  maxLines: number;
  /** Estimated lines the text takes. */
  lines: readonly string[];
  truncated: boolean;
}

type Measure = (text: string) => number;

const ELLIPSIS = "…";
/** Estimates run 2% wide: kerning and rounding then only make real lines shorter. */
const SAFETY_FACTOR = 1.02;

/**
 * Picks the largest font size at which the text wraps into the lines the box allows, without
 * splitting a word (long words are common in Albanian); a word is split only when no size avoids it.
 * When even the smallest size is too big, the text is shortened (at a word when possible) and
 * ends in "…". The result never has more lines than allowed, nor a line wider than the box.
 */
export function fitText(rawText: string, box: TextBox): FittedText {
  const text = rawText.replace(/\s+/g, " ").trim();
  const sizes = [...box.fontSizesPx].sort((a, b) => b - a);
  const smallest = sizes.at(-1);
  if (smallest === undefined) throw new Error("TextBox needs at least one font size");

  const wholeWords = (size: number) => text.split(" ").every((word) => lineWidthPx(word, box, size) <= textWidthPx(box));
  for (const keepWordsWhole of [true, false]) {
    for (const size of sizes) {
      if (keepWordsWhole && !wholeWords(size)) continue;
      const maxLines = linesAllowed(box, size);
      const lines = wrapText(text, box, size);
      if (lines.length <= maxLines) return { text, fontSizePx: size, maxLines, lines, truncated: false };
    }
  }

  const maxLines = linesAllowed(box, smallest);
  const measure = measurer(box, smallest);
  const shortened = shortenToFit(text, textWidthPx(box), measure, maxLines);
  const lines = wrapWithMeasure(shortened, textWidthPx(box), measure);
  return { text: shortened, fontSizePx: smallest, maxLines, lines, truncated: true };
}

/** Lines that fit the box height at this size, after the vertical padding. */
export function linesAllowed(box: TextBox, fontSizePx: number): number {
  const padding = 2 * (box.padEm ?? 0.1) * fontSizePx;
  const byHeight = Math.floor((box.heightPx - padding) / (fontSizePx * box.lineHeight));
  return Math.max(1, Math.min(byHeight, box.maxLines ?? Number.POSITIVE_INFINITY));
}

/** Width the lines may use: the box minus any side padding. */
export function textWidthPx(box: TextBox): number {
  return box.widthPx - 2 * (box.padXPx ?? 0);
}

/** Height the fitted text takes, padding included. Never more than the box. */
export function textHeightPx(box: TextBox, fitted: FittedText): number {
  const padding = 2 * (box.padEm ?? 0.1) * fitted.fontSizePx;
  return fitted.lines.length * fitted.fontSizePx * box.lineHeight + padding;
}

/**
 * Greedy word wrap with estimated widths, like the browser with `overflow-wrap: anywhere`:
 * a word wider than the line is broken between characters.
 */
export function wrapText(text: string, box: TextBox, fontSizePx: number): string[] {
  return wrapWithMeasure(text, textWidthPx(box), measurer(box, fontSizePx));
}

/** Estimated width in px of one line of text set in this box at this size. */
export function lineWidthPx(text: string, box: TextBox, fontSizePx: number): number {
  return measurer(box, fontSizePx)(text);
}

function wrapWithMeasure(text: string, widthPx: number, measure: Measure): string[] {
  const lines: string[] = [];
  let line = "";

  for (const word of text.split(" ").filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate) <= widthPx) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    const pieces = breakWord(word, widthPx, measure);
    line = pieces.pop() ?? "";
    lines.push(...pieces);
  }

  if (line) lines.push(line);
  return lines;
}

function breakWord(word: string, widthPx: number, measure: Measure): string[] {
  const pieces: string[] = [];
  let piece = "";
  for (const char of word) {
    if (piece && measure(piece + char) > widthPx) {
      pieces.push(piece);
      piece = "";
    }
    piece += char;
  }
  if (piece) pieces.push(piece);
  return pieces;
}

function shortenToFit(text: string, widthPx: number, measure: Measure, maxLines: number): string {
  const fits = (candidate: string) => wrapWithMeasure(candidate, widthPx, measure).length <= maxLines;

  const words = text.split(" ");
  for (let count = words.length - 1; count > 0; count--) {
    const candidate = `${words.slice(0, count).join(" ").replace(/[\s,;:–-]+$/, "")}${ELLIPSIS}`;
    if (fits(candidate)) return candidate;
  }

  const chars = [...text];
  for (let count = chars.length - 1; count > 0; count--) {
    const candidate = `${chars.slice(0, count).join("")}${ELLIPSIS}`;
    if (fits(candidate)) return candidate;
  }
  return ELLIPSIS;
}

function measurer(box: TextBox, fontSizePx: number): Measure {
  return (text) =>
    estimateTextWidth(box.uppercase ? text.toUpperCase() : text, fontSizePx, box.font, box.letterSpacingEm);
}

/** Estimated rendered width in px of text in one of our fonts, a little on the wide side. */
export function estimateTextWidth(
  text: string,
  fontSizePx: number,
  font: FontFaceId,
  letterSpacingEm = 0,
): number {
  let em = 0;
  for (const char of text) em += charAdvanceEm(font, char) + letterSpacingEm;
  return em * fontSizePx * SAFETY_FACTOR;
}
