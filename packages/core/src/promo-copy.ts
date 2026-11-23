import { z } from "zod";

/** What the copywriter returns for one product: the on-screen slogan and the chosen style. */
export const PromoCopySchema = z.object({
  slogan: z.string().min(1).max(80),
  styleId: z.string().min(1),
});

export type PromoCopy = z.infer<typeof PromoCopySchema>;
