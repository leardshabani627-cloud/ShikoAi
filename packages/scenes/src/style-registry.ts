import { boldStyle } from "../styles/bold/style";
import { cleanStyle } from "../styles/clean/style";
import { luxuryStyle } from "../styles/luxury/style";
import type { SceneStyle } from "./scene-style";

const STYLES: readonly SceneStyle[] = [cleanStyle, boldStyle, luxuryStyle];

/** Every style a video can be rendered in, in a stable order. */
export function listStyles(): readonly SceneStyle[] {
  return STYLES;
}

/** The style with this id. Throws for an unknown id, naming the known ones. */
export function getStyle(id: string): SceneStyle {
  const style = STYLES.find((candidate) => candidate.meta.id === id);
  if (style) return style;

  const known = STYLES.map((candidate) => candidate.meta.id).join(", ");
  throw new Error(`Unknown style "${id}". Known styles: ${known}`);
}
