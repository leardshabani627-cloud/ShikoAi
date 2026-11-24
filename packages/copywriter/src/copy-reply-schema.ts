import { PROMO_COPY_LIMITS, STYLE_IDS } from "@shikoai/core";
import { z } from "zod";

const { slogan, shortDescription } = PROMO_COPY_LIMITS;

/**
 * The JSON shape the model must answer with (sent as structured output). Plain on purpose: word limits
 * can't be enforced by a JSON schema, so the answer is checked again with PromoCopySchema from core.
 */
export const CopyReplySchema = z.object({
  slogan: z.string().describe(`The on-screen slogan, at most ${slogan.words} words`),
  shortDescription: z.string().describe(`One plain sentence, at most ${shortDescription.words} words`),
  styleId: z.enum(STYLE_IDS).describe("The id of the video style that fits the product best"),
  brandColor: z.string().describe("Accent colour as #RRGGBB"),
});
