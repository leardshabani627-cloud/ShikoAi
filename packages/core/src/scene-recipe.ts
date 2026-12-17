import { z } from "zod";
import type { KitManifest, KitSet } from "./kit-manifest";
import { MODEL_ACTIONS, modelProblems, type KitModel } from "./kit-model";
import { MoodSchema } from "./script";

/** Shapes the kit can draw for an item of kind "shape". */
export const SHAPES = ["box", "cylinder", "cone", "sphere", "torus", "pyramid", "plane"] as const;
export const GROUND_KINDS = ["grass", "sand", "snow", "rock", "water", "asphalt", "floor", "lunar", "mars", "none"] as const;

/** The limits of one place, so Gemini's design stays drawable and quick to render. */
export const PLACE_LIMITS = { places: 4, items: 80, instances: 2000, texts: 6, textLength: 24, span: 150, height: 150, repeat: 400 } as const;

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a colour is #rrggbb");
const Coord = z.number().min(-PLACE_LIMITS.span).max(PLACE_LIMITS.span);

/**
 * One thing in a place: a part from the kit's library or a primitive shape, optionally repeated
 * (a city block, a forest, a crowd) and moving. Flat on purpose: Gemini's JSON schema has no unions.
 */
export const PlaceItemSchema = z.object({
  kind: z.enum(["part", "shape", "model"]),
  /** A part or model name from the manifest, or one of SHAPES. */
  name: z.string().min(1),
  /** Lets a shot aim the camera at this item. */
  id: z.string().regex(/^[a-z0-9-]{1,24}$/).optional(),
  x: Coord,
  z: Coord,
  y: z.number().min(0).max(PLACE_LIMITS.height).default(0),
  /** Degrees around the vertical axis. */
  rotate: z.number().default(0),
  scale: z.number().min(0.1).max(20).default(1),
  /** Width, height, depth of a shape, in metres. */
  size: z.tuple([z.number().min(0.1).max(300), z.number().min(0.1).max(300), z.number().min(0.1).max(300)]).optional(),
  color: Hex.optional(),
  accent: Hex.optional(),
  finish: z.enum(["matte", "metal", "glass", "glow"]).optional(),
  text: z.string().trim().min(1).max(PLACE_LIMITS.textLength).optional(),
  repeat: z
    .object({ pattern: z.enum(["scatter", "row", "ring", "grid"]), count: z.int().min(2).max(PLACE_LIMITS.repeat), spread: z.number().min(1).max(300) })
    .optional(),
  motion: z
    .object({
      type: z.enum(["spin", "bob", "drive", "rise", "orbit", "wave", "pulse"]),
      toX: Coord.optional(),
      toZ: Coord.optional(),
      speed: z.number().min(0.1).max(5).optional(),
    })
    .optional(),
  /** What an animated person is doing (models only). */
  action: z.enum(MODEL_ACTIONS).optional(),
});
export type PlaceItem = z.infer<typeof PlaceItemSchema>;

/** One setting of the video, built by the kit from Gemini's recipe. */
export const PlaceSchema = z.object({
  id: z.string().regex(/^place-[1-4]$/),
  /** What the viewer should recognise. */
  about: z.string().trim().min(1).max(200),
  ground: z.object({ kind: z.enum(GROUND_KINDS), color: Hex.optional(), hills: z.number().min(0).max(1).default(0) }),
  sky: MoodSchema,
  items: z.array(PlaceItemSchema).min(1).max(PLACE_LIMITS.items),
});
export type Place = z.infer<typeof PlaceSchema>;

export const ScenePlanSchema = z.object({ places: z.array(PlaceSchema).min(1).max(PLACE_LIMITS.places) });
export type ScenePlan = z.infer<typeof ScenePlanSchema>;
export type ScenePlanInput = z.input<typeof ScenePlanSchema>;

/** What in one place the kit can't draw or the limits don't allow. Empty when it is buildable. */
export function placeProblems(place: Place, manifest: KitManifest): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  let instances = 0;
  let texts = 0;
  for (const item of place.items) {
    if (item.kind === "part" && !manifest.parts.some((part) => part.name === item.name)) problems.push(`unknown part "${item.name}"`);
    if (item.kind === "shape" && !(SHAPES as readonly string[]).includes(item.name)) problems.push(`unknown shape "${item.name}"`);
    if (item.id && ids.has(item.id)) problems.push(`item id "${item.id}" is used twice`);
    if (item.id) ids.add(item.id);
    instances += item.repeat?.count ?? 1;
    if (item.text) texts += 1;
  }
  if (instances > PLACE_LIMITS.instances) problems.push(`${instances} instances (max ${PLACE_LIMITS.instances})`);
  if (texts > PLACE_LIMITS.texts) problems.push(`${texts} texts (max ${PLACE_LIMITS.texts})`);
  problems.push(...modelProblems(place.items, manifest.models));
  return problems.map((problem) => `${place.id}: ${problem}`);
}

/** A scene plan that only uses parts the kit has, within the limits, with unique place ids. */
export function scenePlanSchemaFor(manifest: KitManifest) {
  return ScenePlanSchema.superRefine(({ places }, ctx) => {
    const seen = new Set<string>();
    places.forEach((place, index) => {
      if (seen.has(place.id)) ctx.addIssue({ code: "custom", path: ["places", index, "id"], message: `place id ${place.id} is used twice` });
      seen.add(place.id);
      for (const message of placeProblems(place, manifest)) ctx.addIssue({ code: "custom", path: ["places", index], message });
    });
  });
}

/** The catalogue entries a plan's places use, once each, in catalogue order. */
export function usedModels(plan: ScenePlan | undefined, manifest: KitManifest): KitModel[] {
  const names = new Set(plan?.places.flatMap((place) => place.items.filter((item) => item.kind === "model").map((item) => item.name)) ?? []);
  return manifest.models.filter((model) => names.has(model.name));
}

/** One built place as a kit set: the generic camera moves, aimed at "center" or one of its item ids. */
function placeSet(place: Place, manifest: KitManifest): KitSet {
  const targets = place.items.flatMap((item) => (item.id ? [item.id] : []));
  return {
    about: place.about,
    cameras: manifest.moves,
    safeCamera: "establishing",
    moods: [place.sky],
    actors: [],
    options: { target: ["center", ...targets] },
  };
}

/** The kit's menu plus this video's built places, each as a set the shots can use. */
export function manifestWithPlaces(manifest: KitManifest, plan?: ScenePlan): KitManifest {
  if (!plan) return manifest;
  const sets = { ...manifest.sets };
  for (const place of plan.places) sets[place.id] = placeSet(place, manifest);
  return { ...manifest, sets };
}
