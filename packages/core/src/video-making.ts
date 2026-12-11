import type { KitManifest } from "./kit-manifest";
import type { Research, ResearchKind } from "./research";
import type { Mood, Script, ScriptLine } from "./script";
import type { Place, ScenePlan } from "./scene-recipe";
import type { ShotList, StillReview } from "./shot-list";
import type { VoiceTrack } from "./timing";
import type { RenderedVideoFile, VideoJob } from "./video-job";
import type { VideoRequest } from "./video-request";

/** Port: finds facts with sources for a factual prompt. Never throws; no facts is an answer. */
export interface Researcher {
  research(prompt: string, kind: ResearchKind): Promise<Research>;
}

/** Port: the AI director (Gemini). Throws RefusedError, QuotaError or InvalidReplyError. */
export interface Director {
  /** "fiction" for what-if, alternate history and invented worlds; else "factual". */
  classify(prompt: string): Promise<ResearchKind>;
  write(request: VideoRequest, research: Research): Promise<Script>;
  /** The same script cut to fit `seconds` when the voice came out too long. */
  shorten(script: Script, seconds: number): Promise<Script>;
  /** The places of this video, built from the manifest's parts. */
  design(script: Script, research: Research, manifest: KitManifest): Promise<ScenePlan>;
  /** One place designed again, keeping its id, after the still check said it doesn't show what it should. */
  redesign(place: Place, reason: string, script: Script, manifest: KitManifest): Promise<Place>;
  /** `manifest` includes this video's places (manifestWithPlaces). */
  direct(script: Script, voice: VoiceTrack, manifest: KitManifest): Promise<ShotList>;
  /** Looks at the contact sheets (one still per shot, labelled with its time) and says which shots to change. */
  review(sheetPaths: readonly string[], shots: ShotList, manifest: KitManifest, times: readonly number[]): Promise<StillReview>;
}

/** Port: speaks the lines and times every display word. Throws VoiceTooLongError when it can't fit. */
export interface VoiceMaker {
  speak(lines: readonly ScriptLine[], options: { maxSeconds: number; dir: string }): Promise<VoiceTrack>;
}

export interface ScoreFiles {
  musicPath: string;
  sfxPath: string;
  /** Hit kind → times in seconds, e.g. `{ boom: [4.2] }`, for flashes on screen. */
  hits: Record<string, number[]>;
}

/** Port: music and effects made in code from the shots and the voice. */
export interface ScoreMaker {
  compose(input: { shots: ShotList; voice: VoiceTrack; mood: Mood; seconds: number; dir: string }): Promise<ScoreFiles>;
}

export interface CompositionInput {
  script: Script;
  voice: VoiceTrack;
  shots: ShotList;
  hits: Record<string, number[]>;
  seconds: number;
  places?: ScenePlan;
}

/** Port: the scene kit. Writes a HyperFrames composition folder and returns its path. */
export interface CompositionBuilder {
  manifest(): KitManifest;
  build(input: CompositionInput, dir: string): Promise<string>;
}

export interface Stills {
  /** Contact sheets in order, up to 9 stills each, every still labelled with its time. */
  sheetPaths: string[];
  framePaths: string[];
  /** Indexes (into the times asked for) of frames that are near-black, flat or blown out. */
  bad: number[];
}

/** Port: renders stills of a composition and the final MP4 with the mixed sound. */
export interface VideoRenderer {
  stills(sceneDir: string, times: readonly number[], outDir: string): Promise<Stills>;
  render(input: { sceneDir: string; voicePath: string; musicPath: string; sfxPath: string; seconds: number; outPath: string }): Promise<RenderedVideoFile>;
}

/** Port: keeps a job's record (the JSON next to the MP4). */
export interface VideoJobStore {
  save(job: VideoJob): Promise<string>;
  load(jobId: string): Promise<VideoJob | undefined>;
}
