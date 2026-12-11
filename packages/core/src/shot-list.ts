import { z } from "zod";
import type { KitManifest } from "./kit-manifest";
import { MoodSchema } from "./script";

export const OverlaySchema = z.object({
  kind: z.string(),
  text: z.string().trim().min(1).max(40),
  sub: z.string().trim().max(60).optional(),
});
export type Overlay = z.infer<typeof OverlaySchema>;

/** One shot, cued to the first word of a spoken line that starts with `cueWord`. */
export const ShotSchema = z.object({
  cueLine: z.int().min(1),
  cueWord: z.string().trim().min(1),
  set: z.string(),
  camera: z.string(),
  mood: MoodSchema,
  actors: z.array(z.string()),
  options: z.record(z.string(), z.string()),
  letterbox: z.boolean(),
  overlay: OverlaySchema.optional(),
});
export type Shot = z.infer<typeof ShotSchema>;

export const SHOTS_PER_VIDEO = { min: 4, max: 14 } as const;

export const ShotListSchema = z.object({ shots: z.array(ShotSchema).min(SHOTS_PER_VIDEO.min).max(SHOTS_PER_VIDEO.max) });
export type ShotList = z.infer<typeof ShotListSchema>;

/** A shot list that only names parts the kit has, in spoken order. */
export function shotListSchemaFor(manifest: KitManifest) {
  return ShotListSchema.superRefine(({ shots }, ctx) => {
    shots.forEach((shot, index) => {
      for (const message of kitProblems(shot, manifest)) ctx.addIssue({ code: "custom", path: ["shots", index], message });
      const previous = shots[index - 1];
      if (previous && shot.cueLine < previous.cueLine) {
        ctx.addIssue({ code: "custom", path: ["shots", index, "cueLine"], message: "cueLine goes backwards" });
      }
    });
    if (shots[0] && shots[0].cueLine !== 1) {
      ctx.addIssue({ code: "custom", path: ["shots", 0, "cueLine"], message: "the first shot starts on line 1" });
    }
  });
}

/** What in one shot the kit doesn't have. Empty when the shot is buildable. */
export function kitProblems(shot: Shot, manifest: KitManifest): string[] {
  const set = manifest.sets[shot.set];
  if (!set) return [`unknown set "${shot.set}"`];

  const problems: string[] = [];
  if (!set.cameras.some((camera) => camera.name === shot.camera)) problems.push(`set ${shot.set} has no camera "${shot.camera}"`);
  if (!set.moods.includes(shot.mood)) problems.push(`set ${shot.set} has no mood "${shot.mood}"`);
  for (const actor of shot.actors) {
    if (!set.actors.some((known) => known.name === actor)) problems.push(`set ${shot.set} has no actor "${actor}"`);
  }
  for (const [option, value] of Object.entries(shot.options)) {
    if (!set.options[option]?.includes(value)) problems.push(`set ${shot.set} has no option ${option}="${value}"`);
  }
  if (shot.overlay && !manifest.overlays.some((overlay) => overlay.name === shot.overlay?.kind)) {
    problems.push(`unknown overlay "${shot.overlay.kind}"`);
  }
  return problems;
}

/** The still check's verdict on one shot. */
export const StillVerdictSchema = z.object({
  index: z.int().min(0),
  /** "rebuild": the shot's built place itself doesn't show what the line says. */
  verdict: z.enum(["ok", "camera", "set", "rebuild"]),
  /** For "camera" and "set": the camera to use instead. */
  camera: z.string().optional(),
  /** For "set": the set to use instead. */
  set: z.string().optional(),
  reason: z.string(),
});
export type StillVerdict = z.infer<typeof StillVerdictSchema>;

export const StillReviewSchema = z.object({ shots: z.array(StillVerdictSchema) });
export type StillReview = z.infer<typeof StillReviewSchema>;
