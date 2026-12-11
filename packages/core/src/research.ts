import { z } from "zod";

export const SourceSchema = z.object({ title: z.string().min(1), url: z.url() });
export type Source = z.infer<typeof SourceSchema>;

/** One sentence found in a source, kept with where it came from. */
export const FactSchema = z.object({ text: z.string().min(1), sourceUrl: z.url() });
export type Fact = z.infer<typeof FactSchema>;

/** A factual prompt gets facts with sources; fiction ("what if…") gets none and no claim check. */
export const ResearchKindSchema = z.enum(["factual", "fiction"]);
export type ResearchKind = z.infer<typeof ResearchKindSchema>;

export const ResearchSchema = z.object({
  kind: ResearchKindSchema,
  facts: z.array(FactSchema),
  sources: z.array(SourceSchema),
});
export type Research = z.infer<typeof ResearchSchema>;
