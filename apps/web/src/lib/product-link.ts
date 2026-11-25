/**
 * The link as the user typed it, made into an http(s) URL ("shop.com/p/1" → "https://shop.com/p/1"),
 * or null when it can't be one.
 */
export function productLinkFrom(typed: string): string | null {
  const text = typed.trim();
  if (!text || /\s/.test(text)) return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}
