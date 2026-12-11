import type { VideoJob, VideoRequest } from "@shikoai/core";
import type { VideoMaker } from "@shikoai/pipeline";
import { randomUUID } from "node:crypto";
import type { JobView } from "@/lib/job-view";
import { toJobView } from "./job-view";
import { videoMaker } from "./video-maker";

/** A job this server started, followed through its events until the pipeline returns. */
interface LiveJob {
  id: string;
  request: VideoRequest;
  queuedAt: string;
  /** The pipeline's record as of its last event: steps so far, the script once written. */
  record?: Readonly<VideoJob>;
  result?: VideoJob;
  /** Set when makeVideo itself threw (e.g. the job record couldn't be saved). */
  crash?: string;
}

interface Registry {
  jobs: Map<string, LiveJob>;
  /** Renders are heavy, so jobs run one after another. */
  queue: Promise<void>;
  /** Ids waiting or running, in order, for the page's place in line. */
  waiting: string[];
}

const KEEP_JOBS = 50;
const holder = globalThis as typeof globalThis & { shikoVideoJobs?: Registry };
const registry: Registry = (holder.shikoVideoJobs ??= { jobs: new Map(), queue: Promise.resolve(), waiting: [] });
// A registry kept across a dev reload from before `waiting` existed.
registry.waiting ??= [];

/** Queues a video job and returns its id at once; the page follows it with findVideoJob. */
export function startVideoJob(request: VideoRequest): string {
  const maker = videoMaker();
  const live: LiveJob = { id: randomUUID(), request, queuedAt: new Date().toISOString() };
  registry.jobs.set(live.id, live);
  forgetOldJobs();
  registry.waiting.push(live.id);
  registry.queue = registry.queue.then(() => runJob(maker, live));
  return live.id;
}

/** The job's current view: live while this server runs it, else from its saved record. */
export async function findVideoJob(jobId: string): Promise<JobView | undefined> {
  const live = registry.jobs.get(jobId);
  if (live) return liveView(live);

  const saved = await videoMaker().findJob(jobId);
  return saved && toJobView(saved);
}

/** The finished job's record, wherever it is, e.g. to serve its video file. */
export async function findFinishedJob(jobId: string): Promise<VideoJob | undefined> {
  return registry.jobs.get(jobId)?.result ?? (await videoMaker().findJob(jobId));
}

async function runJob(maker: VideoMaker, live: LiveJob): Promise<void> {
  try {
    const made = await maker.makeVideo(live.request, { jobId: live.id, onEvent: (_event, job) => (live.record = job) });
    live.result = made.job;
  } catch (error) {
    live.crash = error instanceof Error ? error.message : String(error);
  } finally {
    registry.waiting = registry.waiting.filter((id) => id !== live.id);
  }
}

function liveView(live: LiveJob): JobView {
  if (live.result) return toJobView(live.result, live.queuedAt);

  const record: VideoJob = live.record ?? { id: live.id, status: "queued", createdAt: live.queuedAt, request: live.request, events: [] };
  const crashed: VideoJob | undefined = live.crash ? { ...record, status: "failed", error: { step: "rendering", message: live.crash } } : undefined;
  return toJobView(crashed ?? record, live.queuedAt, Math.max(0, registry.waiting.indexOf(live.id)));
}

function forgetOldJobs(): void {
  for (const [id, job] of registry.jobs) {
    if (registry.jobs.size <= KEEP_JOBS) return;
    if (job.result || job.crash) registry.jobs.delete(id);
  }
}
