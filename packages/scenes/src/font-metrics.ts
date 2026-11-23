import { MEASURED_ADVANCES_EM, MEASURED_CHARACTERS } from "./font-widths.generated";

/** A font face our styles set text in, as `<family>-<weight>`. */
export type FontFaceId = keyof typeof MEASURED_ADVANCES_EM;

interface FontTable {
  advances: ReadonlyMap<string, number>;
  /** Used for characters the table doesn't cover: the widest lower-case letter. */
  fallbackEm: number;
}

const tables = new Map<FontFaceId, FontTable>();

function tableFor(font: FontFaceId): FontTable {
  const cached = tables.get(font);
  if (cached) return cached;

  const widths = MEASURED_ADVANCES_EM[font];
  const advances = new Map<string, number>();
  [...MEASURED_CHARACTERS].forEach((char, index) => {
    const width = widths[index] ?? 0;
    if (width > 0) advances.set(char, width);
  });
  const lowercase = [..."abcdefghijklmnopqrstuvwxyz"].map((char) => advances.get(char) ?? 0);
  const table = { advances, fallbackEm: Math.max(...lowercase) };
  tables.set(font, table);
  return table;
}

/** Advance width of one character in a font, in em. */
export function charAdvanceEm(font: FontFaceId, char: string): number {
  const { advances, fallbackEm } = tableFor(font);
  const known = advances.get(char);
  if (known !== undefined) return known;

  // "Ł" or "ș" are not in the table: measure their base letter instead.
  const base = char.normalize("NFD").charAt(0);
  const baseWidth = base !== char ? advances.get(base) : undefined;
  if (baseWidth !== undefined) return baseWidth;

  return (char.codePointAt(0) ?? 0) >= 0x2e80 ? 1.0 : fallbackEm;
}

export const FONT_FACES = Object.keys(MEASURED_ADVANCES_EM) as FontFaceId[];

/** The CSS font-family name of each face, as HyperFrames embeds it. */
export const FONT_FAMILY_NAMES: Readonly<Record<FontFaceId, string>> = {
  "inter-400": "Inter",
  "inter-700": "Inter",
  "league-gothic-400": "League Gothic",
  "archivo-black-400": "Archivo Black",
  "playfair-display-400": "Playfair Display",
  "playfair-display-700": "Playfair Display",
};
