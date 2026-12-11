import {
  manifestWithPlaces,
  timeShots,
  type Director,
  type KitManifest,
  type ScenePlan,
  type Script,
  type Shot,
  type ShotList,
  type StillReview,
  type VideoRenderer,
  type WordTiming,
} from "@shikoai/core";
import path from "node:path";
import { reviewedShot, safeShot, voidShot } from "./shot-fixes";

export interface CheckLoopInput {
  shots: ShotList;
  words: readonly WordTiming[];
  seconds: number;
  /** The kit's own manifest; this video's places are added to it. */
  manifest: KitManifest;
  /** The places Gemini designed, if any. A rejected place is designed again once. */
  places?: ScenePlan;
  script: Script;
  /** Writes the composition for a shot list and returns its folder. */
  build(shots: ShotList, places?: ScenePlan): Promise<string>;
  renderer: Pick<VideoRenderer, "stills">;
  director: Pick<Director, "review" | "redesign">;
  dir: string;
  rounds?: number;
}

export interface CheckLoopResult {
  shots: ShotList;
  /** The places as they ended up (a redesigned place replaces the first one). */
  places?: ScenePlan;
  /** What changed, as "shot N: reason" or "place-N: reason". */
  fixes: string[];
}

/** The middle of every shot: what the stills show and the reviewer judges. */
export function stillTimes(shots: ShotList, words: readonly WordTiming[], seconds: number): number[] {
  return timeShots(shots.shots, words, seconds).map((shot) => Math.round(((shot.t + shot.end) / 2) * 100) / 100);
}

async function reviewOrNothing(input: CheckLoopInput, manifest: KitManifest, sheets: string[], shots: ShotList, times: number[]): Promise<StillReview> {
  try {
    return await input.director.review(sheets, shots, manifest, times);
  } catch {
    return { shots: [] };
  }
}

interface Round {
  manifest: KitManifest;
  bad: readonly number[];
  review: StillReview;
  redesigned: ReadonlySet<string>;
  /** Places to design again, with the reviewer's reason (filled in by fixShot). */
  rebuild: Map<string, string>;
  fixes: string[];
}

/** One shot after the still check: blank → safe camera; a reviewer's camera or set; a rejected place → rebuild once, then the void. */
function fixShot(shot: Shot, index: number, round: Round): Shot {
  if (round.bad.includes(index)) {
    round.fixes.push(`shot ${index + 1}: blank still, safe camera`);
    return safeShot(shot, round.manifest);
  }
  const verdict = round.review.shots.find((v) => v.index === index && v.verdict !== "ok");
  if (!verdict) return shot;
  if (verdict.verdict === "rebuild") {
    if (!round.manifest.sets[shot.set]?.options.target) return shot;
    if (!round.redesigned.has(shot.set)) {
      if (!round.rebuild.has(shot.set)) round.rebuild.set(shot.set, verdict.reason);
      return shot;
    }
    round.fixes.push(`shot ${index + 1}: ${verdict.reason}, title`);
    return voidShot(shot, round.manifest);
  }
  const fixed = reviewedShot(shot, verdict, round.manifest);
  if (fixed !== shot) round.fixes.push(`shot ${index + 1}: ${verdict.reason}`);
  return fixed;
}

/** Designs each rejected place again (once). A place that can't be redesigned sends its shots to the void. */
async function redesignPlaces(input: CheckLoopInput, places: ScenePlan, round: Round, shots: Shot[]): Promise<{ places: ScenePlan; shots: Shot[] }> {
  let plan = places;
  let next = shots;
  for (const [id, reason] of round.rebuild) {
    const before = plan.places.find((place) => place.id === id);
    if (!before) continue;
    try {
      const after = await input.director.redesign(before, reason, input.script, input.manifest);
      plan = { places: plan.places.map((place) => (place.id === id ? after : place)) };
      round.fixes.push(`${id}: ${reason}, designed again`);
    } catch {
      round.fixes.push(`${id}: ${reason}, title`);
      next = next.map((shot) => (shot.set === id ? voidShot(shot, round.manifest) : shot));
    }
  }
  const manifest = manifestWithPlaces(input.manifest, plan);
  const retargeted = next.map((shot) => {
    const targets = manifest.sets[shot.set]?.options.target;
    const target = shot.options.target;
    return targets && target && !targets.includes(target) ? { ...shot, options: { ...shot.options, target: "center" } } : shot;
  });
  return { places: plan, shots: retargeted };
}

/**
 * The still check: build, take one still per shot, and fix what is wrong. A near-black, flat or blown-out
 * still gets its set's safe camera (then the kit's fallback shot); other problems the reviewer names get
 * the camera or set it asks for, and a built place it rejects is designed again once (then its shots go to
 * the title void). Repeats until nothing changes or `rounds` (default 2) are used. A review that fails
 * counts as "all fine"; the brightness check still applies.
 */
export async function runCheckLoop(input: CheckLoopInput): Promise<CheckLoopResult> {
  const rounds = input.rounds ?? 2;
  let shots = input.shots;
  let places = input.places;
  const fixes: string[] = [];
  const redesigned = new Set<string>();

  for (let index = 1; index <= rounds; index += 1) {
    const manifest = manifestWithPlaces(input.manifest, places);
    const sceneDir = await input.build(shots, places);
    const times = stillTimes(shots, input.words, input.seconds);
    const stills = await input.renderer.stills(sceneDir, times, path.join(input.dir, `stills-${index}`));
    const review = await reviewOrNothing(input, manifest, stills.sheetPaths, shots, times);
    const round: Round = { manifest, bad: stills.bad, review, redesigned, rebuild: new Map(), fixes };

    let next = shots.shots.map((shot, i) => fixShot(shot, i, round));
    if (places && round.rebuild.size > 0) {
      ({ places, shots: next } = await redesignPlaces(input, places, round, next));
      for (const id of round.rebuild.keys()) redesigned.add(id);
    }
    const changed = round.rebuild.size > 0 || next.some((shot, i) => shot !== shots.shots[i]);
    shots = { shots: next };
    if (!changed) break;
  }
  return { shots, places, fixes };
}
