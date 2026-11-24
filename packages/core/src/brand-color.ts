import { z } from "zod";

/** A brand colour as #RRGGBB. Anything else is refused, because it ends up inside CSS. */
export const BrandColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a #RRGGBB colour");
