import { timeShots, type Mood, type ShotList, type TimedShot, type VoiceTrack } from "@shikoai/core";

export const HIT_KINDS = ["impact", "boom", "thunder", "clash", "roar", "whoosh"] as const;
export type HitKind = (typeof HIT_KINDS)[number];

export interface Span {
  from: number;
  to: number;
}

/** Everything score.py needs to write music.wav and sfx.wav. Times in seconds. */
export interface ScoreSpec {
  seconds: number;
  mood: Mood;
  cuts: number[];
  hits: { t: number; kind: HitKind }[];
  heartbeat: Span | null;
  hooves: Span[];
  silence: Span[];
  drums: (Span & { bpm: number; gain: number })[];
}

/** Moods that carry war drums for the whole video, and how fast. */
const DRUMS: Partial<Record<Mood, { bpm: number; gain: number }>> = {
  battle: { bpm: 104, gain: 1 },
  storm: { bpm: 96, gain: 0.9 },
  sunset: { bpm: 92, gain: 0.6 },
  gold: { bpm: 92, gain: 0.6 },
  dawn: { bpm: 88, gain: 0.5 },
};

const ms = (seconds: number) => Math.round(seconds * 1000) / 1000;

/** Nothing lands in the last moment: the video ends on the end card. */
const END_GUARD = 0.2;

function shotEffects(shot: TimedShot, firstBattle: boolean): { hits: ScoreSpec["hits"]; hooves: Span[]; silence: Span[] } {
  const hits: ScoreSpec["hits"] = [];
  const hooves: Span[] = [];
  const silence: Span[] = [];
  const within = (t: number) => t < shot.end - 0.1;

  if (shot.overlay?.kind === "wait") silence.push({ from: ms(Math.max(0, shot.t - 0.25)), to: ms(shot.end - 0.15) });
  else if (shot.overlay) hits.push({ t: shot.t + 0.05, kind: "impact" });
  if (shot.actors.includes("cavalry")) hooves.push({ from: shot.t, to: shot.end });
  if (shot.actors.includes("cannons")) for (const dt of [0.6, 1.7]) if (within(shot.t + dt)) hits.push({ t: shot.t + dt, kind: "boom" });
  if (shot.mood === "storm" && within(shot.t + 0.8)) hits.push({ t: shot.t + 0.8, kind: "thunder" });
  if (shot.set === "battlefield") {
    for (let t = shot.t + 0.3; within(t); t += 0.5) hits.push({ t, kind: "clash" });
    if (firstBattle) hits.push({ t: shot.t + 0.3, kind: "roar" });
  }
  return { hits, hooves, silence };
}

/** The score for a timed shot list: a whoosh into every cut, effects per shot, drums by mood. */
export function scoreSpecFor(shots: ShotList, voice: VoiceTrack, mood: Mood, seconds: number): ScoreSpec {
  const timed = timeShots(shots.shots, voice.words, seconds);
  const cuts = timed.slice(1).map((shot) => shot.t);
  const firstBattle = timed.findIndex((shot) => shot.set === "battlefield");
  const spec: ScoreSpec = { seconds, mood, cuts, hits: [], heartbeat: null, hooves: [], silence: [], drums: [] };

  timed.forEach((shot, index) => {
    const effects = shotEffects(shot, index === firstBattle);
    spec.hits.push(...effects.hits);
    spec.hooves.push(...effects.hooves);
    spec.silence.push(...effects.silence);
  });
  spec.hits.push(...cuts.map((t) => ({ t, kind: "whoosh" as const })));
  spec.hits = spec.hits.map((hit) => ({ ...hit, t: ms(hit.t) })).filter((hit) => hit.t <= seconds - END_GUARD).sort((a, b) => a.t - b.t);

  const firstCut = cuts[0];
  if (firstCut !== undefined) spec.heartbeat = { from: 0, to: firstCut - 0.1 };
  const drums = DRUMS[mood];
  if (drums && firstCut !== undefined) spec.drums.push({ from: firstCut, to: seconds - 2, ...drums });
  return spec;
}

/** Hit times the picture flashes on: booms and thunder. */
export function flashHits(spec: ScoreSpec): Record<string, number[]> {
  const of = (kind: HitKind) => spec.hits.filter((hit) => hit.kind === kind).map((hit) => hit.t);
  return { boom: of("boom"), thunder: of("thunder"), impact: of("impact") };
}
