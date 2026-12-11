// Renders one still of every camera move in the scene kit and fails on near-black, flat or blown-out frames:
//   pnpm kit:check            (all sets)       pnpm kit:check castle   (one set)       pnpm kit:check all battle   (one mood)
//   pnpm kit:check places     (every built-place fixture)                      pnpm kit:check places stadium
// Writes the composition and stills to output/kit-check/ and prints the contact sheet's path.
import type { CompositionInput, Mood, ScenePlan, Shot } from "@shikoai/core";
import { captureStills } from "@shikoai/renderer";
import { createKitBuilder } from "@shikoai/scenes";
import path from "node:path";
import { repoRoot } from "./cli-setup";
import { placeShots } from "./kit-check-places";

const SHOT_SECONDS = 2.5;
const NIGHT_CAMERAS = new Set(["wall-top", "charge-side"]);

function kitShots(only?: string, mood?: Mood): Shot[] {
  const manifest = createKitBuilder().manifest();
  return Object.entries(manifest.sets)
    .filter(([name]) => !only || only === "all" || name === only)
    .flatMap(([name, set]) =>
      set.cameras.map((camera) => ({
        cueLine: 0,
        cueWord: "shot",
        set: name,
        camera: camera.name,
        mood: mood ?? ((NIGHT_CAMERAS.has(camera.name) ? "night" : "sunset") as Mood),
        actors: set.actors.map((actor) => actor.name),
        options: {},
        letterbox: false,
        overlay: name === "title-void" ? { kind: "big-word", text: "WAIT." } : undefined,
      })),
    )
    .map((shot, index) => ({ ...shot, cueLine: index + 1 }));
}

function fixture(shots: Shot[], places?: ScenePlan): CompositionInput {
  const words = shots.map((_, index) => ({ w: "shot", s: index * SHOT_SECONDS + 0.2, e: index * SHOT_SECONDS + 0.6, line: index + 1 }));
  return {
    script: {
      title: "Kit check",
      hook: "Every camera move.",
      lines: shots.map(() => ({ display: "shot", spoken: "shot" })),
      claims: [],
      caption: { description: "kit check", hashtags: ["#a", "#b", "#c"], sources: [] },
      mood: "sunset",
      fiction: true,
    },
    voice: { wavPath: "", words, segments: words.map((w) => ({ start: w.s, end: w.e, text: w.w })), durationSeconds: shots.length * SHOT_SECONDS },
    shots: { shots },
    hits: { boom: shots.flatMap((s, i) => (s.camera === "cannon-fire" ? [i * SHOT_SECONDS + 0.9] : [])) },
    seconds: shots.length * SHOT_SECONDS,
    places,
  };
}

const built = process.argv[2] === "places" ? placeShots(process.argv[3]) : undefined;
const shots = built?.shots ?? kitShots(process.argv[2], process.argv[3] as Mood | undefined);
const dir = path.join(repoRoot, "output", "kit-check");
const sceneDir = await createKitBuilder().build(fixture(shots, built?.plan), path.join(dir, "scene"));
console.log(`Built ${shots.length} camera moves; capturing stills…`);
const stills = await captureStills(sceneDir, shots.map((_, i) => i * SHOT_SECONDS + 1.3), path.join(dir, "stills"));
const isVoid = (i: number) => shots[i]?.set === "title-void";
stills.stats.forEach((s, i) => {
  const verdict = stills.bad.includes(i) && !isVoid(i) ? "BAD" : "ok ";
  console.log(`${verdict} ${shots[i]?.set}/${shots[i]?.camera}  luma ${s.meanLuma.toFixed(0)}  spread ${s.spread.toFixed(0)}`);
});
console.log(`Contact sheets: ${stills.sheetPaths.join(", ")}`);
const bad = stills.bad.filter((i) => !isVoid(i));
if (bad.length > 0) process.exitCode = 1;
else console.log(`all ${shots.length} camera moves OK`);
