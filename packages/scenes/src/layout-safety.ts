import { safeAreaEdgesCrossed, type FrameEdge, type PlatformPreset, type Rect } from "@shikoai/core";
import { TEXT_BOX_KEYS, type StyleLayout, type TextBoxKey } from "./scene-style";
import type { TextBox } from "./text-fit";

export interface UnsafeTextBox {
  key: TextBoxKey;
  edges: FrameEdge[];
}

export function textBoxRect(box: TextBox): Rect {
  return { x: box.x, y: box.y, width: box.widthPx, height: box.heightPx };
}

/** Text boxes of a layout that reach into the platform's unsafe area, with the edges they cross. */
export function findUnsafeTextBoxes(layout: StyleLayout, preset: PlatformPreset): UnsafeTextBox[] {
  return TEXT_BOX_KEYS.flatMap((key) => {
    const edges = safeAreaEdgesCrossed(textBoxRect(layout.textBoxes[key]), preset);
    return edges.length > 0 ? [{ key, edges }] : [];
  });
}

/** Throws when any text box of the layout reaches into the platform's unsafe area. */
export function assertLayoutIsSafe(layout: StyleLayout, preset: PlatformPreset, styleId: string): void {
  const unsafe = findUnsafeTextBoxes(layout, preset);
  if (unsafe.length === 0) return;

  const list = unsafe.map(({ key, edges }) => `${key} (${edges.join(", ")})`).join("; ");
  throw new Error(`Style "${styleId}" puts text outside the ${preset.label} safe area: ${list}`);
}
