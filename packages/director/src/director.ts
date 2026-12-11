import type { GoogleGenAI } from "@google/genai";
import type { Director, Research, Script } from "@shikoai/core";
import { z } from "zod";
import { checkClaims, legendClaims } from "./claim-check";
import { DESIGN_SYSTEM, designUserPrompt, redesignUserPrompt } from "./design-prompt";
import { DesignReplySchema, designReplySchemaFor, RedesignReplySchema, redesignReplySchemaFor } from "./design-reply";
import { createGeminiModel, type GeminiModelOptions, type ModelClient } from "./gemini-model";
import { askFor, jsonSchemaOf } from "./model-reply";
import { REVIEW_SYSTEM, ReviewReplySchema, reviewReplySchema, reviewUserPrompt } from "./review-prompt";
import { SCRIPT_SYSTEM, ScriptReplySchema, scriptReplySchemaFor, scriptUserPrompt, shortenUserPrompt, REFUSE_RULE, type ScriptReply } from "./script-prompt";
import { SHOT_SYSTEM, ShotListReplySchema, shotReplySchemaFor, shotUserPrompt } from "./shot-prompt";

const ClassifyReplySchema = z.object({ refused: z.string(), kind: z.enum(["factual", "fiction"]) });
const CLASSIFY_SYSTEM = `You sort video requests. "fiction" for what-if stories, alternate history, invented worlds and characters; "factual" for real history, people, places, science and events.\n${REFUSE_RULE}`;

function toScript(reply: ScriptReply, fiction: boolean, sources: Script["caption"]["sources"]): Script {
  const { title, hook, lines, claims, mood, caption } = reply;
  return { title, hook, lines, claims, mood, caption: { ...caption, sources }, fiction };
}

/**
 * The director over any ModelClient: classify (fiction or not, or refuse), write the script, shorten it,
 * design the places from the kit's parts, pick the shots, and review the stills. Every answer is checked with Zod and repaired once.
 * write() runs the claim check against the research it was given.
 */
export function createDirector(model: ModelClient): Director {
  return {
    async classify(prompt) {
      const reply = await askFor(model, { system: CLASSIFY_SYSTEM, user: `Request: "${prompt}"`, schema: jsonSchemaOf(ClassifyReplySchema), thinking: "minimal" }, ClassifyReplySchema);
      return reply.kind;
    },

    async write(request, research: Research) {
      const user = scriptUserPrompt(request, research);
      const reply = await askFor(model, { system: SCRIPT_SYSTEM, user, schema: jsonSchemaOf(ScriptReplySchema), thinking: "low" }, scriptReplySchemaFor(request.seconds));
      return checkClaims(toScript(reply, research.kind === "fiction", []), research);
    },

    async shorten(script, seconds) {
      const user = shortenUserPrompt({ title: script.title, hook: script.hook, lines: script.lines }, seconds);
      const reply = await askFor(model, { system: SCRIPT_SYSTEM, user, schema: jsonSchemaOf(ScriptReplySchema), thinking: "low" }, scriptReplySchemaFor(seconds));
      return { ...toScript(reply, script.fiction, script.caption.sources), claims: script.claims };
    },

    async design(script, research, manifest) {
      const request = { system: DESIGN_SYSTEM, user: designUserPrompt(script, research, manifest), schema: jsonSchemaOf(DesignReplySchema), thinking: "low" as const };
      return askFor(model, request, designReplySchemaFor(manifest), designReplySchemaFor(manifest, true));
    },

    async redesign(place, reason, script, manifest) {
      const request = { system: DESIGN_SYSTEM, user: redesignUserPrompt(place, reason, script, manifest), schema: jsonSchemaOf(RedesignReplySchema), thinking: "low" as const };
      return askFor(model, request, redesignReplySchemaFor(manifest, place.id), redesignReplySchemaFor(manifest, place.id, true));
    },

    async direct(script, voice, manifest) {
      const user = shotUserPrompt(script, voice, manifest, legendClaims(script));
      return askFor(model, { system: SHOT_SYSTEM, user, schema: jsonSchemaOf(ShotListReplySchema), thinking: "low" }, shotReplySchemaFor(manifest));
    },

    async review(sheetPaths, shots, manifest, times) {
      const request = { system: REVIEW_SYSTEM, user: reviewUserPrompt(shots, manifest, times), images: sheetPaths, schema: jsonSchemaOf(ReviewReplySchema), thinking: "low" as const };
      return askFor(model, request, reviewReplySchema);
    },
  };
}

/** The director on Gemini's free models. The caller makes the client with the API key. */
export function createGeminiDirector(client: GoogleGenAI, options: GeminiModelOptions = {}): Director {
  return createDirector(createGeminiModel(client, options));
}
