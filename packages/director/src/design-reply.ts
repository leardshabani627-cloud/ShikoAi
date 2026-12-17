import { GROUND_KINDS, MODEL_ACTIONS, MOODS, PLACE_LIMITS, SHAPES, scenePlanSchemaFor, type KitManifest, type Place, type ScenePlan } from "@shikoai/core";
import { z } from "zod";

// What Gemini answers for a design, loose on purpose: the kit's exact rules are checked after tidying.
const Hex = z.string();
const ItemReplySchema = z.object({
  kind: z.enum(["part", "shape", "model"]),
  name: z.string(),
  id: z.string().optional(),
  x: z.number(),
  z: z.number(),
  y: z.number().optional(),
  rotate: z.number().optional(),
  scale: z.number().optional(),
  size: z.array(z.number()).optional(),
  color: Hex.optional(),
  accent: Hex.optional(),
  finish: z.enum(["matte", "metal", "glass", "glow"]).optional(),
  text: z.string().optional(),
  repeat: z.object({ pattern: z.enum(["scatter", "row", "ring", "grid"]), count: z.int(), spread: z.number() }).optional(),
  motion: z.object({ type: z.enum(["spin", "bob", "drive", "rise", "orbit", "wave", "pulse"]), toX: z.number().optional(), toZ: z.number().optional(), speed: z.number().optional() }).optional(),
  action: z.enum(MODEL_ACTIONS).optional(),
});
const PlaceReplySchema = z.object({
  id: z.string(),
  about: z.string(),
  ground: z.object({ kind: z.enum(GROUND_KINDS), color: Hex.optional(), hills: z.number().optional() }),
  sky: z.enum(MOODS),
  items: z.array(ItemReplySchema),
});
export const DesignReplySchema = z.object({ places: z.array(PlaceReplySchema) });
export const RedesignReplySchema = z.object({ place: PlaceReplySchema });
type ItemReply = z.infer<typeof ItemReplySchema>;
type PlaceReply = z.infer<typeof PlaceReplySchema>;

const within = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const coord = (value: number) => within(value, -PLACE_LIMITS.span, PLACE_LIMITS.span);
const optional = <T>(value: T | undefined, fit: (value: T) => T) => (value === undefined ? undefined : fit(value));
/** "Steam_Cloud" → "steam-cloud"; nothing when no usable letters are left. */
const idOf = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || undefined;

/** Numbers just out of range are slips (a 2 cm table top, speed 8), not design mistakes: bring them into range. */
function fitItem(item: ItemReply): ItemReply {
  const { repeat, motion } = item;
  return {
    ...item,
    x: coord(item.x),
    z: coord(item.z),
    y: optional(item.y, (y) => within(y, 0, PLACE_LIMITS.height)),
    scale: optional(item.scale, (scale) => within(scale, 0.1, 20)),
    size: optional(item.size, (size) => size.map((side) => within(side, 0.1, 300))),
    repeat: repeat && { ...repeat, count: within(repeat.count, 2, PLACE_LIMITS.repeat), spread: within(repeat.spread, 1, 300) },
    motion: motion && { ...motion, toX: optional(motion.toX, coord), toZ: optional(motion.toZ, coord), speed: optional(motion.speed, (speed) => within(speed, 0.1, 5)) },
  };
}

/** The reply's loose fields made exact: numbers in range, a size only as [w, h, d], ids as slugs, empty strings dropped; a model keeps its own colours and only a person acts. */
function tidy(place: PlaceReply): unknown {
  const hills = optional(place.ground.hills, (value) => within(value, 0, 1));
  return {
    ...place,
    ground: { ...place.ground, ...(hills === undefined ? {} : { hills }) },
    items: place.items.map(fitItem).map(({ size, id, text, color, accent, action, ...item }) => ({
      ...item,
      ...(size?.length === 3 ? { size } : {}),
      ...(id && idOf(id) ? { id: idOf(id) } : {}),
      ...(text?.trim() ? { text } : {}),
      ...(color && item.kind !== "model" ? { color } : {}),
      ...(accent && item.kind !== "model" ? { accent } : {}),
      ...(action && item.kind === "model" ? { action } : {}),
    })),
  };
}

/** The last resort after a repair: leave out what the kit can't draw, so the rest of the place still gets built. */
function buildableOnly(place: PlaceReply, manifest: KitManifest): PlaceReply {
  const known = (item: ItemReply) => {
    if (item.kind === "model") return manifest.models.some((model) => model.name === item.name);
    return item.kind === "part" ? manifest.parts.some((part) => part.name === item.name) : (SHAPES as readonly string[]).includes(item.name);
  };
  const ids = new Set<string>();
  let texts = 0;
  const items = place.items.filter(known).map((item) => {
    const id = item.id ? idOf(item.id) : undefined;
    const keepId = id !== undefined && !ids.has(id);
    if (keepId) ids.add(id);
    const keepText = Boolean(item.text?.trim()) && (texts += 1) <= PLACE_LIMITS.texts;
    return { ...item, id: keepId ? id : undefined, text: keepText ? item.text : undefined };
  });
  return { ...place, items };
}

/** Gemini's design, checked against the kit's parts and the limits; `lenient` first leaves out what the kit can't draw. */
export function designReplySchemaFor(manifest: KitManifest, lenient = false): z.ZodType<ScenePlan> {
  return DesignReplySchema.transform(({ places }) => ({ places: places.map((place) => tidy(lenient ? buildableOnly(place, manifest) : place)) })).pipe(
    scenePlanSchemaFor(manifest),
  );
}

/** One place designed again; it keeps the id it replaces, whatever the reply says. */
export function redesignReplySchemaFor(manifest: KitManifest, id: string, lenient = false): z.ZodType<Place> {
  return RedesignReplySchema.transform(({ place }) => ({ places: [tidy({ ...(lenient ? buildableOnly(place, manifest) : place), id })] }))
    .pipe(scenePlanSchemaFor(manifest))
    .transform((plan) => plan.places[0] as Place);
}
