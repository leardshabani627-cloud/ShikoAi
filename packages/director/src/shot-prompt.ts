import { MoodSchema, shotListSchemaFor, SHOTS_PER_VIDEO, type KitManifest, type Script, type Shot, type VoiceTrack } from "@shikoai/core";
import { z } from "zod";

export const SHOT_SYSTEM = `You are the film director of a short vertical video. The voice-over is done; you choose the 3D shots from a fixed scene kit.
Rules:
- Use only the sets, cameras, actors, options and overlay kinds in the kit. Read each "about" and pick what shows the line's meaning.
- A shot starts on a spoken line ("cueLine", numbered from 1) at the first word of that line or at a later word of it ("cueWord", copied exactly). The first shot is on line 1, word 1. cueLine never goes back.
- One shot every 2–4 seconds. Never the same set and camera twice in a row.
- About every 10 seconds a pattern break: a big overlay (number, wait, big-word, name, date), a set change, or a letterbox shot.
- Built places (sets "place-1"…"place-4") were designed for this video: prefer them. Their cameras are moves; "target" is what the move aims at: one of the place's targets ("center" for the whole place). Their mood is their own. Use the medieval sets only for medieval stories, and "title-void" for one-word lines.
- The hook line opens on the strongest image for the topic. The last shot uses the first shot's set and camera, so the video loops.
- No overlay on shots that start on line 1: the hook text is on screen then. Overlays only for what the line says: a date or place → "date", a person's name → "name", a big number → "number" (text is the number as digits), a one-word line → "wait" on a "title-void" shot. Overlay text ≤ 40 characters, in the line's words. At most one overlay per shot, and none on the last shot.
- A line that tells a legend gets a "legend" overlay with text "LEGEND".
- "mood" is usually the script's mood; change it only when the story moves (night raid, winter, dawn after victory).
- "flag" is "" or one of the set's flag options: "red-eagle" only for Albanian history; "red" or "none" otherwise.
- "letterbox" true for at most a third of the shots, for the most cinematic moments.
- Fiction may reuse the kit freely; it is all stylised low-poly.`;

const OverlayReplySchema = z.object({ kind: z.string(), text: z.string().trim().min(1).max(40), sub: z.string().trim().max(60) });

export const ShotReplySchema = z.object({
  cueLine: z.int().min(1),
  cueWord: z.string().trim().min(1),
  set: z.string(),
  camera: z.string(),
  mood: MoodSchema,
  actors: z.array(z.string()),
  flag: z.string(),
  /** For a built place: an item id or "center". */
  target: z.string().optional(),
  letterbox: z.boolean(),
  overlay: OverlayReplySchema.optional(),
});
export const ShotListReplySchema = z.object({ shots: z.array(ShotReplySchema).min(SHOTS_PER_VIDEO.min).max(SHOTS_PER_VIDEO.max) });
type ShotReply = z.infer<typeof ShotReplySchema>;

function toShot(reply: ShotReply, manifest: KitManifest): Shot {
  const options = manifest.sets[reply.set]?.options ?? {};
  const { flag, target, overlay, ...rest } = reply;
  return {
    ...rest,
    options: {
      ...(flag && options.flag?.includes(flag) ? { flag } : {}),
      ...(options.target ? { target: target && options.target.includes(target) ? target : "center" } : {}),
    },
    ...(overlay ? { overlay: { kind: overlay.kind, text: overlay.text, ...(overlay.sub ? { sub: overlay.sub } : {}) } } : {}),
  };
}

/** Parses the model's shot list into core Shots and checks each one against the kit. */
export function shotReplySchemaFor(manifest: KitManifest) {
  return ShotListReplySchema.transform(({ shots }) => ({ shots: shots.map((shot) => toShot(shot, manifest)) })).pipe(shotListSchemaFor(manifest));
}

function kitMenu(manifest: KitManifest): string {
  const sets = Object.entries(manifest.sets).map(([name, set]) => ({
    set: name,
    about: set.about,
    cameras: set.cameras,
    actors: set.actors,
    flags: set.options.flag ?? [],
    ...(set.options.target ? { targets: set.options.target, moods: set.moods } : {}),
  }));
  return JSON.stringify({ sets, overlays: manifest.overlays }, null, 1);
}

export function shotUserPrompt(script: Script, voice: VoiceTrack, manifest: KitManifest, legends: readonly string[]): string {
  const lines = script.lines.map((line, i) => {
    const start = voice.segments[i]?.start ?? 0;
    return `${i + 1}. [${start.toFixed(1)} s] ${line.display}`;
  });
  return [
    `Scene kit:\n${kitMenu(manifest)}`,
    `Video: "${script.title}", ${voice.durationSeconds.toFixed(1)} s of voice, mood "${script.mood}"${script.fiction ? ", fiction" : ""}.`,
    `Spoken lines (start time, captions text):\n${lines.join("\n")}`,
    legends.length ? `Told as legends (stamp their lines): ${legends.join(" | ")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
