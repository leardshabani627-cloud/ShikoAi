import type { UiLanguage } from "./messages";

/** The box text while speaking: what was typed before, one space, the words heard so far, cut at the limit. */
export function joinSpoken(typed: string, spoken: string, max: number): string {
  const heard = spoken.trim();
  if (!heard) return typed.slice(0, max);
  const before = typed.trimEnd();
  const joined = before ? `${before} ${heard}` : heard;
  return joined.slice(0, max);
}

/** The language the browser listens for: the one the page is shown in. */
export function speechLanguage(ui: UiLanguage): "sq-AL" | "en-US" {
  return ui === "sq" ? "sq-AL" : "en-US";
}

/** Everything heard since listening started: each result's best guess, finished or still changing. */
export function heardWords(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  return Array.from(results, (result) => result[0]?.transcript ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
