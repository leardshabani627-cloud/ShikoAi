import type { PlatformPreset } from "@shikoai/core";
import { trustedHtml, type TrustedHtml } from "./html-escape";
import { TEXT_BOX_KEYS, type SceneTextBoxes, type TextBoxKey } from "./scene-style";
import type { FittedText, TextBox } from "./text-fit";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export interface SceneVarsInput {
  preset: PlatformPreset;
  boxes: SceneTextBoxes;
  fitted: Readonly<Record<TextBoxKey, FittedText>>;
  brandColor: string;
  brandInk: string;
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

/**
 * The CSS custom properties a template lays itself out with: the frame size, the brand colours
 * and, for every text box, its position, size, padding, alignment and the fitted font size.
 * Built from numbers and validated colours only, so it is safe to put in a raw slot.
 */
export function sceneCssVariables(input: SceneVarsInput): TrustedHtml {
  for (const color of [input.brandColor, input.brandInk]) {
    if (!HEX_COLOR.test(color)) throw new Error(`Not a #RRGGBB colour: ${color}`);
  }

  const lines = [
    `--frame-w: ${input.preset.width}px;`,
    `--frame-h: ${input.preset.height}px;`,
    `--brand: ${input.brandColor};`,
    `--brand-ink: ${input.brandInk};`,
    ...TEXT_BOX_KEYS.flatMap((key) => boxVariables(kebab(key), input.boxes[key], input.fitted[key], input.preset)),
  ];
  return trustedHtml(`:root {\n        ${lines.join("\n        ")}\n      }`);
}

function boxVariables(name: string, box: TextBox, fitted: FittedText, preset: PlatformPreset): string[] {
  const anchoredBottom = box.anchor === "bottom";
  const centered = box.align === "center";
  return [
    `--${name}-x: ${box.x}px;`,
    `--${name}-y: ${box.y}px;`,
    `--${name}-w: ${box.widthPx}px;`,
    `--${name}-h: ${box.heightPx}px;`,
    `--${name}-top: ${anchoredBottom ? "auto" : `${box.y}px`};`,
    `--${name}-bottom: ${anchoredBottom ? `${preset.height - box.y - box.heightPx}px` : "auto"};`,
    `--${name}-size: ${fitted.fontSizePx}px;`,
    `--${name}-pad: ${box.padEm ?? 0.1}em;`,
    `--${name}-padx: ${box.padXPx ?? 0}px;`,
    `--${name}-align: ${centered ? "center" : "left"};`,
    `--${name}-justify: ${centered ? "center" : "flex-start"};`,
  ];
}
