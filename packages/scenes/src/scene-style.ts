import type { Style } from "@shikoai/core";
import type { TextBox } from "./text-fit";

/** Where each piece of text sits in a style's template. Mirrors the boxes in its layout.css. */
export interface SceneTextBoxes {
  name: TextBox;
  price: TextBox;
  slogan: TextBox;
  endName: TextBox;
  endPrice: TextBox;
}

/**
 * What every style exports. The pipeline only uses this interface, so it can switch styles.
 *
 * A style is a folder in `styles/<id>/`: a HyperFrames project whose index.html uses the shared
 * slots (`{{name}}`, `{{priceText}}`, `{{slogan}}`, `{{endName}}`, `{{productImage}}`,
 * `{{brandColor}}`, `{{accentInk}}`, the fitted sizes and `{{{logoMarkup}}}`), plus a style.ts
 * that exports one `SceneStyle`.
 */
export interface SceneStyle {
  /** Id, name and one-line description: what the copywriter reads when it picks a style. */
  meta: Style;
  /** Absolute path of the style's folder (index.html with slots, CSS, assets). */
  directory: string;
  /** Length of the videos this style makes, 10–15 s. */
  durationSeconds: number;
  textBoxes: SceneTextBoxes;
}
