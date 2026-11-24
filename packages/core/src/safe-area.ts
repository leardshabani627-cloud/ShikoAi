import type { PlatformPreset } from "./platform";

/** An axis-aligned box on the canvas, in px from the top-left corner. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FrameEdge = "top" | "bottom" | "left" | "right";

/** The part of the frame no platform UI covers (the narrower right margin is not applied). */
export function safeRect(preset: PlatformPreset): Rect {
  const { top, bottom, left, right } = preset.safeArea;
  return { x: left, y: top, width: preset.width - left - right, height: preset.height - top - bottom };
}

/** Which safe-area edges a box crosses on this platform. Empty when the box is safe. */
export function safeAreaEdgesCrossed(rect: Rect, preset: PlatformPreset): FrameEdge[] {
  const { top, bottom, left, right, rightBelow } = preset.safeArea;
  const rectRight = rect.x + rect.width;
  const rectBottom = rect.y + rect.height;
  const edges = new Set<FrameEdge>();

  if (rect.y < top) edges.add("top");
  if (rectBottom > preset.height - bottom) edges.add("bottom");
  if (rect.x < left) edges.add("left");
  if (rectRight > preset.width - right) edges.add("right");
  if (rightBelow && rectBottom > rightBelow.y && rectRight > preset.width - rightBelow.right) edges.add("right");

  return [...edges];
}

export function isInsideSafeArea(rect: Rect, preset: PlatformPreset): boolean {
  return safeAreaEdgesCrossed(rect, preset).length === 0;
}
