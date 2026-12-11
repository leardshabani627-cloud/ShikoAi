import { StillReviewSchema, type KitManifest, type ShotList, type StillReview } from "@shikoai/core";
import { z } from "zod";

export const REVIEW_SYSTEM = `You check the stills of a short 3D video before it is rendered. The images are contact sheets; each panel is labelled with its time in seconds and shows the middle of one shot. The shot list below gives each shot its number and still time.
For every shot answer:
- "ok" when the picture reads at phone size: a clear subject, not mostly black, not a wall or a close-up of an object filling the frame, not hidden by smoke.
- "camera" when the set is right but the framing is bad: give a better "camera" from that set's list.
- "set" when the picture doesn't show what the shot should show: give another "set" and one of its cameras.
- "rebuild" when the shot is on a built place (a set named place-1…place-4) and the place itself doesn't show what it should (the subject is missing, unrecognisable or wrong): say in "reason" what is wrong with the place.
Text overlays on the stills are fine; judge the 3D picture. Be strict about black, empty or blocked frames and lenient about taste. "reason" is a few words.`;

const VerdictReplySchema = z.object({
  shot: z.int().min(1),
  verdict: z.enum(["ok", "camera", "set", "rebuild"]),
  set: z.string(),
  camera: z.string(),
  reason: z.string(),
});
export const ReviewReplySchema = z.object({ shots: z.array(VerdictReplySchema) });

/** Shot numbers (from 1) become indexes (from 0); empty set/camera fields are dropped. */
export const reviewReplySchema = ReviewReplySchema.transform(
  ({ shots }): StillReview =>
    StillReviewSchema.parse({
      shots: shots.map((v) => ({
        index: v.shot - 1,
        verdict: v.verdict,
        reason: v.reason || v.verdict,
        ...(v.camera ? { camera: v.camera } : {}),
        ...(v.set ? { set: v.set } : {}),
      })),
    }),
);

export function reviewUserPrompt(shots: ShotList, manifest: KitManifest, times: readonly number[]): string {
  const list = shots.shots.map((shot, i) => `${i + 1}. still at ${(times[i] ?? 0).toFixed(1)} s: ${shot.set} / ${shot.camera}${shot.overlay ? ` (overlay "${shot.overlay.text}")` : ""}`);
  const cameras = Object.entries(manifest.sets).map(([name, set]) => `${name}: ${set.cameras.map((c) => c.name).join(", ")}`);
  return `Shots:\n${list.join("\n")}\n\nSets and their cameras:\n${cameras.join("\n")}`;
}
