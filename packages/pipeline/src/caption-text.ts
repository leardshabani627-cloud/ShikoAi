import type { Script } from "@shikoai/core";

/**
 * The post text that goes with the video: the description, the hashtags, then the sources (or a fiction
 * note). Sources live only here, never on the video.
 */
export function captionText(script: Script): string {
  const parts = [script.caption.description.trim(), script.caption.hashtags.join(" ")];
  if (script.fiction) {
    parts.push("Alternate history / fiction.");
  } else if (script.caption.sources.length > 0) {
    parts.push(["Sources:", ...script.caption.sources.map((source) => `- ${source.title}: ${source.url}`)].join("\n"));
  }
  if (!script.fiction && script.claims.some((claim) => claim.status === "legend")) {
    parts.push("Parts of this story are told as legend.");
  }
  return `${parts.join("\n\n")}\n`;
}
