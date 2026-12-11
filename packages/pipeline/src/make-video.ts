import {
  InvalidReplyError,
  manifestWithPlaces,
  VideoRequestSchema,
  VoiceTooLongError,
  type CompositionBuilder,
  type Director,
  type Researcher,
  type ScenePlan,
  type Script,
  type ScoreMaker,
  type ShotList,
  type VideoJob,
  type VideoJobError,
  type VideoJobStore,
  type VideoRenderer,
  type VideoRequest,
  type VoiceMaker,
  type VoiceTrack,
} from "@shikoai/core";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { listSceneStills } from "./scene-stills";
import { captionText } from "./caption-text";
import { runCheckLoop } from "./check-loop";
import { currentStep, failJob, finishJob, jobErrorOf, startJob, type JobListener, type JobRun } from "./job-run";
import { fallbackShots } from "./shot-fixes";

/** Everything makeVideo needs, as ports from core. The composition root passes the real adapters. */
export interface VideoMakerPorts {
  director: Director;
  researcher: Researcher;
  voice: VoiceMaker;
  score: ScoreMaker;
  scenes: CompositionBuilder;
  renderer: VideoRenderer;
  jobs: VideoJobStore;
  /** `<jobId>.mp4`, `<jobId>.json`, `<jobId>-caption.txt`, and a `<jobId>/` work folder go here. */
  outputDir: string;
  newJobId?: () => string;
  now?: () => Date;
}

export interface MakeVideoOptions {
  /** Each step as it starts, with the job record so far (its script once written). */
  onEvent?: JobListener;
  /** A UUID chosen by the caller, so a web page can follow the job before it ends. */
  jobId?: string;
}

export type MadeVideo =
  | { ok: true; job: VideoJob; videoPath: string; captionPath: string; jobPath: string }
  | { ok: false; job: VideoJob; jobPath: string; error: VideoJobError };

export interface VideoMaker {
  /** Throws only for an invalid request or job id; every other failure ends as a failed job. */
  makeVideo(request: VideoRequest, options?: MakeVideoOptions): Promise<MadeVideo>;
  findJob(jobId: string): Promise<VideoJob | undefined>;
  /** The job's scene stills so far (one PNG per shot), for the page to show while it waits. */
  sceneStills(jobId: string): Promise<string[]>;
}

/** The voice ends with a 1.2 s tail; the end card needs a little more. */
const END_PAD = 0.6;
const videoSeconds = (voice: VoiceTrack, max: number) => Math.round(Math.min(max, Math.max(10, voice.durationSeconds + END_PAD)) * 1000) / 1000;

/** A prompt to a finished video: research → script → voice → places → shots → build → still check → render. */
export function createVideoMaker(ports: VideoMakerPorts): VideoMaker {
  return {
    findJob: (jobId) => ports.jobs.load(jobId),
    sceneStills: (jobId) => listSceneStills(ports.outputDir, jobId),
    async makeVideo(input, options = {}) {
      const request = VideoRequestSchema.parse(input);
      const id = options.jobId === undefined ? (ports.newJobId?.() ?? randomUUID()) : z.uuid().parse(options.jobId);
      const run = startJob(id, request, ports.now ?? (() => new Date()), options.onEvent);
      try {
        return await runSteps(run, ports);
      } catch (error) {
        const failure = jobErrorOf(error, currentStep(run.job));
        return { ok: false, job: run.job, jobPath: await failJob(run, ports.jobs, failure), error: failure };
      }
    },
  };
}

async function speak(run: JobRun, ports: VideoMakerPorts, script: Script, dir: string): Promise<{ script: Script; voice: VoiceTrack }> {
  const { seconds } = run.job.request;
  try {
    return { script, voice: await ports.voice.speak(script.lines, { maxSeconds: seconds - END_PAD, dir }) };
  } catch (error) {
    if (!(error instanceof VoiceTooLongError)) throw error;
    run.emit({ type: "voicing", note: "Too long; shortening the script" });
    const shorter = await ports.director.shorten(script, seconds);
    return { script: shorter, voice: await ports.voice.speak(shorter.lines, { maxSeconds: seconds - END_PAD, dir }) };
  }
}

/** The places of this video, or undefined when the design can't be used (the ready sets). Other errors (quota) throw. */
async function design(run: JobRun, ports: VideoMakerPorts, script: Script): Promise<ScenePlan | undefined> {
  const research = run.job.research ?? { kind: "fiction" as const, facts: [], sources: [] };
  try {
    return await ports.director.design(script, research, ports.scenes.manifest());
  } catch (error) {
    if (!(error instanceof InvalidReplyError)) throw error;
    return undefined;
  }
}

type Settled<T> = { ok: true; value: T } | { ok: false; error: unknown };
const settle = <T>(promise: Promise<T>): Promise<Settled<T>> =>
  promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );

/**
 * The voice and the places at the same time: both need only the script. The design's own failure is
 * reported once the voice is done, under "designing". A script the voice step shortened is designed again.
 */
async function voiceAndPlaces(run: JobRun, ports: VideoMakerPorts, written: Script, dir: string) {
  run.emit({ type: "voicing" });
  const early = settle(design(run, ports, written));
  const spoken = await speak(run, ports, written, dir);

  run.emit({ type: "designing" });
  const designed = spoken.script === written ? await early : await settle(design(run, ports, spoken.script));
  if (!designed.ok) throw designed.error;
  if (!designed.value) run.emit({ type: "designing", note: "Using the ready sets" });
  return { ...spoken, places: designed.value };
}

async function direct(run: JobRun, ports: VideoMakerPorts, script: Script, voice: VoiceTrack, places?: ScenePlan): Promise<ShotList> {
  const manifest = manifestWithPlaces(ports.scenes.manifest(), places);
  try {
    return await ports.director.direct(script, voice, manifest);
  } catch (error) {
    if (!(error instanceof InvalidReplyError)) throw error;
    run.emit({ type: "directing", note: "Using the safe shot list" });
    return fallbackShots(script, manifest);
  }
}

async function runSteps(run: JobRun, ports: VideoMakerPorts): Promise<MadeVideo> {
  const { job, emit } = run;
  const dir = path.join(ports.outputDir, job.id);
  await mkdir(dir, { recursive: true });

  emit({ type: "researching" });
  const kind = await ports.director.classify(job.request.prompt);
  job.research = await ports.researcher.research(job.request.prompt, kind);

  emit({ type: "writing", note: `${job.research.facts.length} facts` });
  job.script = await ports.director.write(job.request, job.research);

  const spoken = await voiceAndPlaces(run, ports, job.script, dir);
  const script = (job.script = spoken.script);
  const voice = spoken.voice;
  const seconds = videoSeconds(voice, job.request.seconds);
  const designed = (job.places = spoken.places);

  emit({ type: "directing" });
  const directed = await direct(run, ports, script, voice, designed);

  emit({ type: "building" });
  const build = (shots: ShotList, places?: ScenePlan, hits: Record<string, number[]> = {}) =>
    ports.scenes.build({ script, voice, shots, hits, seconds, ...(places ? { places } : {}) }, path.join(dir, "scene"));
  await build(directed, designed);

  emit({ type: "checking" });
  const checkInput = { shots: directed, places: designed, script, words: voice.words, seconds, manifest: ports.scenes.manifest(), build, dir };
  const checked = await runCheckLoop({ ...checkInput, renderer: ports.renderer, director: ports.director });
  [job.shots, job.fixes, job.places] = [checked.shots, checked.fixes, checked.places];

  emit({ type: "rendering" });
  const score = await ports.score.compose({ shots: checked.shots, voice, mood: script.mood, seconds, dir });
  const sceneDir = await build(checked.shots, checked.places, score.hits);
  const outPath = path.join(ports.outputDir, `${job.id}.mp4`);
  job.video = await ports.renderer.render({ sceneDir, voicePath: voice.wavPath, musicPath: score.musicPath, sfxPath: score.sfxPath, seconds, outPath });

  const captionPath = (job.captionPath = path.join(ports.outputDir, `${job.id}-caption.txt`));
  await writeFile(captionPath, captionText(script), "utf8");
  const jobPath = await finishJob(run, ports.jobs, job.video.path);
  return { ok: true, job, videoPath: job.video.path, captionPath, jobPath };
}
