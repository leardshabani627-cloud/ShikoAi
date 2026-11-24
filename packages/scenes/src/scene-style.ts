import type { FrameAspect, Style } from "@shikoai/core";
import type { TextBox } from "./text-fit";

/** Every piece of text a style shows, by where it sits. */
export interface SceneTextBoxes {
  name: TextBox;
  price: TextBox;
  slogan: TextBox;
  endName: TextBox;
  endPrice: TextBox;
  cta: TextBox;
}

export type TextBoxKey = keyof SceneTextBoxes;

export const TEXT_BOX_KEYS: readonly TextBoxKey[] = ["name", "price", "slogan", "endName", "endPrice", "cta"];

/** One frame shape of a style: where its text goes, and the stylesheet that places everything else. */
export interface StyleLayout {
  /** File in the style folder with the non-text positions for this aspect, e.g. "square.css". */
  stylesheet: string;
  textBoxes: SceneTextBoxes;
}

/**
 * What every style exports. The pipeline only uses this interface, so it can switch styles.
 *
 * A style is a folder in `styles/<id>/`: a HyperFrames project whose index.html uses the shared
 * slots (`{{name}}`, `{{priceText}}`, `{{slogan}}`, `{{endName}}`, `{{ctaText}}`,
 * `{{productImage}}`, `{{frameWidth}}`, `{{frameHeight}}`, `{{{sceneVars}}}`, `{{{logoMarkup}}}`),
 * plus a style.ts that exports one `SceneStyle`.
 */
export interface SceneStyle {
  /** Id, name and one-line description: what the copywriter reads when it picks a style. */
  meta: Style;
  /** Absolute path of the style's folder (index.html with slots, CSS, assets). */
  directory: string;
  /** Length of the videos this style makes, 10–15 s. */
  durationSeconds: number;
  /** The button text on the end card. */
  ctaText: string;
  /** One layout per frame shape: 9:16 for TikTok, Reels and Shorts, 1:1 for the Instagram feed. */
  layouts: Readonly<Record<FrameAspect, StyleLayout>>;
}
