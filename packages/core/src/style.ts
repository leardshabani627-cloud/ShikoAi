import { z } from "zod";

/** Every look a video can be made in. @shikoai/scenes has one scene template per id. */
export const STYLE_IDS = ["clean", "bold", "luxury"] as const;

export const StyleIdSchema = z.enum(STYLE_IDS);

export type StyleId = z.infer<typeof StyleIdSchema>;

/** A visual look for a promo video. Each style maps to a scene template in @shikoai/scenes. */
export const StyleSchema = z.object({
  id: StyleIdSchema,
  name: z.string().min(1),
  /** One line the copywriter reads when it picks a style for a product. */
  description: z.string().min(1),
});

export type Style = z.infer<typeof StyleSchema>;
