const LIGHT_INK = "#FFFFFF";
const DARK_INK = "#161514";

/** WCAG relative luminance of a #RRGGBB colour (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Not a #RRGGBB colour: ${hex}`);

  const [r = 0, g = 0, b = 0] = match.slice(1).map((pair) => {
    const channel = Number.parseInt(pair, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #RRGGBB colours (1 to 21). */
export function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

/** The text colour (white or near-black) that reads best on a brand-coloured surface. */
export function inkOnBrandColor(brandColor: string): string {
  const onLight = contrastRatio(brandColor, LIGHT_INK);
  const onDark = contrastRatio(brandColor, DARK_INK);
  return onLight >= onDark ? LIGHT_INK : DARK_INK;
}
