import type { ScoreMaker } from "@shikoai/core";
import path from "node:path";
import type { PythonRunner } from "./python-runner";
import { flashHits, scoreSpecFor } from "./score-spec";

/** Music and effects synthesised in Python from the score spec: no samples, no licences. */
export function createCodeScore(options: { run: PythonRunner }): ScoreMaker {
  return {
    async compose({ shots, voice, mood, seconds, dir }) {
      const spec = scoreSpecFor(shots, voice, mood, seconds);
      await options.run("score.py", { ...spec, out: dir });
      return { musicPath: path.join(dir, "music.wav"), sfxPath: path.join(dir, "sfx.wav"), hits: flashHits(spec) };
    },
  };
}
