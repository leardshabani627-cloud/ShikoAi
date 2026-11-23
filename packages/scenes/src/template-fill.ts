import { escapeHtml, type TrustedHtml } from "./html-escape";

/** A slot value: plain text (escaped on the way in) or trusted markup (raw slots only). */
export type SlotValue = string | { readonly trusted: TrustedHtml };

/** `{{{name}}}` (raw markup) or `{{name}}` (escaped text). */
const SLOT_PATTERN = /\{\{\{\s*(\w+)\s*\}\}\}|\{\{\s*(\w+)\s*\}\}/g;

/**
 * Fills a scene template. Every `{{slot}}` gets its value HTML-escaped; a `{{{slot}}}` takes only
 * a `{ trusted }` value. Throws when a slot has no value or a value has no slot, so a typo in a
 * template or in the filler fails loudly instead of rendering "{{name}}" into a video.
 */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, SlotValue>>,
): string {
  const used = new Set<string>();

  const filled = template.replace(SLOT_PATTERN, (_match, rawSlot?: string, textSlot?: string) => {
    const slot = rawSlot ?? textSlot ?? "";
    const value = values[slot];
    if (value === undefined) throw new Error(`Template slot {{${slot}}} has no value`);

    used.add(slot);
    return rawSlot ? rawValue(slot, value) : escapeHtml(textValue(slot, value));
  });

  const unused = Object.keys(values).filter((slot) => !used.has(slot));
  if (unused.length > 0) {
    throw new Error(`Values without a slot in the template: ${unused.join(", ")}`);
  }
  return filled;
}

function rawValue(slot: string, value: SlotValue): string {
  if (typeof value === "object") return value.trusted;
  throw new Error(`Slot {{{${slot}}}} takes trusted markup only, not plain text`);
}

function textValue(slot: string, value: SlotValue): string {
  if (typeof value === "string") return value;
  throw new Error(`Slot {{${slot}}} takes plain text, not markup`);
}
