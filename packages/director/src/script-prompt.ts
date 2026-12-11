import { countSpokenWords, MoodSchema, ScriptLineSchema, spokenWordBudget, type Research, type VideoRequest } from "@shikoai/core";
import { z } from "zod";

/** What ShikoAi never makes. The model puts a one-line reason in `refused` instead of a script. */
export const REFUSE_RULE =
  'If the request asks for sexual content, hate against a group, gore or torture, or attacks, mocks or ' +
  'invents wrongdoing for a real living person, set "refused" to one short sentence saying why and fill ' +
  'the other fields with placeholders. Otherwise "refused" is "".';

export const SCRIPT_SYSTEM = `You write the voice-over for ShikoAi: short vertical videos (TikTok, Reels, Shorts) told by an epic, calm narrator over 3D scenes.
Rules:
- The hook is the first spoken line: 10 words or fewer, concrete (a name, a number, a twist), no greeting. "hook" is that line or a 2–6 word cut of it.
- One idea per line, 6–14 words, short lines at turns. Something new every 3–4 seconds. One-word lines ("Wait.") are allowed as a beat.
- "display" is what the captions show: digits for numbers and years, names with their real spelling and diacritics. "spoken" has the same words in the same order, written as the narrator says them: "1443" → "fourteen forty-three", "25,000" → "twenty-five thousand", no symbols, no digits, no brackets.
- Facts only from the research list. If a well-known detail is not in the list, leave it out or tell it as a legend ("It is said…") and give it status "legend". Never invent numbers, dates, quotes or names.
- Every number, date, name tied to an event, quote and superlative in the script goes in "claims" with status "sourced" (in the research) or "legend".
- Fiction (what-if, alternate history, invented worlds): tell it as fiction, no claims, nothing presented as real history.
- Real people are shown only as silhouettes; no gore, no cruelty in detail.
- The last line lands on an image that loops back to the hook. No "follow for more", no question to the viewer.
- No clichés: no "little did they know", "in a world where", "buckle up", "let's dive in", "you won't believe".
- "caption.description": 1–3 plain sentences for the post, no hashtags, no links. "caption.hashtags": 8–15 tags, English and Albanian mixed, each starting with #.
- "mood" is the light of the whole video.
${REFUSE_RULE}`;

export const ScriptReplySchema = z.object({
  refused: z.string(),
  title: z.string().trim().min(1).max(60),
  hook: z.string().trim().min(1).max(60),
  lines: z.array(ScriptLineSchema).min(2).max(12),
  claims: z.array(z.object({ text: z.string().min(1), status: z.enum(["sourced", "legend"]) })),
  caption: z.object({ description: z.string().min(1).max(600), hashtags: z.array(z.string().regex(/^#\S+$/)).min(3).max(15) }),
  mood: MoodSchema,
});
export type ScriptReply = z.infer<typeof ScriptReplySchema>;

/** The reply schema with this length's word budget (10 words of slack; the voice step trims the rest). */
export function scriptReplySchemaFor(seconds: number) {
  const { max } = spokenWordBudget(seconds);
  return ScriptReplySchema.superRefine((reply, ctx) => {
    const words = countSpokenWords(reply.lines);
    if (words > max + 10) ctx.addIssue({ code: "custom", path: ["lines"], message: `${words} spoken words; at most ${max} fit in ${seconds} s` });
    if (/\d/.test(reply.lines.map((line) => line.spoken).join(" "))) {
      ctx.addIssue({ code: "custom", path: ["lines"], message: '"spoken" must spell every number out in words, no digits' });
    }
  });
}

function researchBlock(research: Research): string {
  if (research.kind === "fiction") return "This is fiction: no research, no claims.";
  if (research.facts.length === 0) return "Research found nothing. Keep to what is certain and widely known, and tell anything else as a legend.";
  return `Research (the only facts you may state as fact):\n${research.facts.map((fact, i) => `${i + 1}. ${fact.text}`).join("\n")}`;
}

export function scriptUserPrompt(request: VideoRequest, research: Research): string {
  const { min, max } = spokenWordBudget(request.seconds);
  return [
    `Video request: "${request.prompt}"`,
    `Length: ${request.seconds} seconds, so ${min}–${max} spoken words in all lines together.`,
    researchBlock(research),
    "If the request is short (just a topic), pick the most dramatic true story in it. If it is detailed, follow it.",
  ].join("\n\n");
}

export function shortenUserPrompt(script: { title: string; hook: string; lines: unknown }, seconds: number): string {
  const { max } = spokenWordBudget(seconds);
  return [
    `This script is too long for ${seconds} seconds when spoken. Cut it to at most ${max - 8} spoken words.`,
    "Keep the hook and the last line, keep the facts and claims you keep unchanged, drop the weakest lines first.",
    `Script:\n${JSON.stringify(script, null, 2)}`,
  ].join("\n\n");
}
