import { kitProblems, manifestWithPlaces, timeShots, type CompositionBuilder, type CompositionInput, type ScenePlan, type TimedShot } from "@shikoai/core";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { compositionHtml } from "./composition-html";
import { copyKit, loadKitManifest } from "./kit-files";

/** The values data.js hands to the kit's runtime. */
export interface CompositionData {
  WORDS: CompositionInput["voice"]["words"];
  SEGMENTS: CompositionInput["voice"]["segments"];
  SHOTS: TimedShot[];
  HITS: Record<string, number[]>;
  VIDEO: { duration: number; hook: string; title: string };
  /** The places Gemini designed; the kit builds each one as a set. */
  PLACES?: ScenePlan;
}

/** Everything the kit needs, with each shot placed on the timeline. Throws CueNotFoundError for a bad cue. */
export function compositionData(input: CompositionInput): CompositionData {
  const manifest = manifestWithPlaces(loadKitManifest(), input.places);
  const problems = input.shots.shots.flatMap((shot, index) => kitProblems(shot, manifest).map((p) => `shot ${index}: ${p}`));
  if (problems.length > 0) throw new Error(`The shot list uses parts the kit doesn't have:\n${problems.join("\n")}`);

  return {
    WORDS: input.voice.words,
    SEGMENTS: input.voice.segments,
    SHOTS: timeShots(input.shots.shots, input.voice.words, input.seconds),
    HITS: input.hits,
    VIDEO: { duration: input.seconds, hook: input.script.hook, title: input.script.title },
    ...(input.places ? { PLACES: input.places } : {}),
  };
}

/** One `window.X = …;` line per value. JSON with `<` escaped, so no text can close a tag. */
export function dataScript(data: CompositionData): string {
  return Object.entries(data)
    .map(([name, value]) => `window.${name} = ${JSON.stringify(value).replace(/</g, "\\u003c")};`)
    .join("\n")
    .concat("\n");
}

/** The scene kit as a CompositionBuilder: copies the kit and writes index.html and data.js. */
export function createKitBuilder(): CompositionBuilder {
  return {
    manifest: loadKitManifest,
    async build(input, dir) {
      const data = compositionData(input);
      await mkdir(dir, { recursive: true });
      await copyKit(dir);
      await writeFile(path.join(dir, "index.html"), compositionHtml(input.seconds), "utf8");
      await writeFile(path.join(dir, "data.js"), dataScript(data), "utf8");
      return dir;
    },
  };
}
