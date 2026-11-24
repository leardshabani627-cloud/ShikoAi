import { z } from "zod";
import { BrandColorSchema } from "./brand-color";
import { StyleIdSchema } from "./style";

/** The languages the copywriter writes in: Albanian and English. */
export const COPY_LANGUAGES = ["sq", "en"] as const;

export const CopyLanguageSchema = z.enum(COPY_LANGUAGES);

export type CopyLanguage = z.infer<typeof CopyLanguageSchema>;

/** How long the on-screen text may be. Words keep it readable in a 10–15 s video; characters keep it on screen. */
export const PROMO_COPY_LIMITS = {
  slogan: { words: 6, characters: 60 },
  shortDescription: { words: 12, characters: 110 },
} as const;

/** Words as a reader counts them: runs of non-space characters. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

const CopyLineSchema = (limit: { words: number; characters: number }) =>
  z
    .string()
    .transform((text) => text.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1)
        .max(limit.characters)
        .refine((text) => countWords(text) <= limit.words, {
          error: (issue) => `At most ${limit.words} words (got ${countWords(String(issue.input))})`,
        }),
    );

/** What the copywriter returns for one product: the on-screen text, the style and the accent colour. */
export const PromoCopySchema = z.object({
  slogan: CopyLineSchema(PROMO_COPY_LIMITS.slogan),
  shortDescription: CopyLineSchema(PROMO_COPY_LIMITS.shortDescription),
  styleId: StyleIdSchema,
  brandColor: BrandColorSchema,
});

export type PromoCopy = z.infer<typeof PromoCopySchema>;
