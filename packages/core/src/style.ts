import { z } from "zod";

/** A visual look for a promo video. Each style maps to a scene template in @shikoai/scenes. */
export const StyleSchema = z.object({
  /** Kebab-case id, e.g. "bold-neon". */
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  /** One line the copywriter reads when it picks a style for a product. */
  description: z.string().min(1),
});

export type Style = z.infer<typeof StyleSchema>;
