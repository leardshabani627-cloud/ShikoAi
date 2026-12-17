import { z } from "zod";
import { KitModelSchema } from "./kit-model";
import { MoodSchema } from "./script";

/** A named part of the kit with a sentence the director reads to choose it. */
export const KitPartSchema = z.object({ name: z.string().regex(/^[a-z0-9-]+$/), about: z.string().min(1) });
export type KitPart = z.infer<typeof KitPartSchema>;

/** One ready 3D set: its tested camera moves, the actors it can show and its options. */
export const KitSetSchema = z.object({
  about: z.string().min(1),
  cameras: z.array(KitPartSchema).min(1),
  /** A wide move that always reads; used when a shot keeps failing the still check. */
  safeCamera: z.string(),
  moods: z.array(MoodSchema).min(1),
  actors: z.array(KitPartSchema),
  /** Option name → allowed values, e.g. `flag: ["red-eagle", "none"]`. */
  options: z.record(z.string(), z.array(z.string()).min(1)),
});
export type KitSet = z.infer<typeof KitSetSchema>;

/** The menu of the scene kit: what the director may use. Read from `packages/scenes/kit/kit-manifest.json`. */
export const KitManifestSchema = z
  .object({
    sets: z.record(z.string().regex(/^[a-z0-9-]+$/), KitSetSchema),
    overlays: z.array(KitPartSchema).min(1),
    /** The set and camera of the hook shot when the director's list can't be used. */
    fallback: z.object({ set: z.string(), camera: z.string() }),
    /** The parts library Gemini builds places from (one `about` line each). */
    parts: z.array(KitPartSchema).default([]),
    /** The camera moves of a built place, aimed at an item; `establishing` is the safe one. */
    moves: z.array(KitPartSchema).default([]),
    /** Real 3D models Gemini can place (CC0 packs by Kenney), each with its files and real-size scale. */
    models: z.array(KitModelSchema).default([]),
  })
  .superRefine((manifest, ctx) => {
    for (const [name, set] of Object.entries(manifest.sets)) {
      if (!set.cameras.some((camera) => camera.name === set.safeCamera)) {
        ctx.addIssue({ code: "custom", message: `${name}: safeCamera ${set.safeCamera} is not one of its cameras` });
      }
    }
    if (manifest.moves.length > 0 && !manifest.moves.some((move) => move.name === "establishing")) {
      ctx.addIssue({ code: "custom", message: "moves must include establishing" });
    }
    if (!manifest.sets[manifest.fallback.set]) {
      ctx.addIssue({ code: "custom", message: `fallback set ${manifest.fallback.set} does not exist` });
    }
  });
export type KitManifest = z.infer<typeof KitManifestSchema>;
