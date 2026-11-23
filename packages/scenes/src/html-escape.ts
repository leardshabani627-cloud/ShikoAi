const HTML_ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Makes any text safe inside HTML text and inside quoted attribute values:
 * `<script>` shows as the characters "<script>", a quote can't close an attribute.
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);
}

declare const trustedHtmlBrand: unique symbol;

/** Markup our own code built from escaped parts. Only this may fill a raw {{{slot}}}. */
export type TrustedHtml = string & { readonly [trustedHtmlBrand]: true };

/** Marks markup as trusted. Call it only on markup assembled from constants and escapeHtml(). */
export function trustedHtml(markup: string): TrustedHtml {
  return markup as TrustedHtml;
}
