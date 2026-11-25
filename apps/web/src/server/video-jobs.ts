import type { MakeVideoRequest, VideoJob, VideoJobEvent, VideoJobStatus } from "@shikoai/core";
import type { VideoMaker } from "@shikoai/pipeline";
import { randomUUID } from "node:crypto";
import type { JobView } from "@/lib/job-view";
import { toJobView } from "./job-view";
import { videoMaker } from "./video-maker";

/** A job this server started, followed through its events until the pipeline returns. */
interface LiveJob {
  id: string;
  request: MakeVideoRequest;
  queuedAt: string;
  status: VideoJobStatus;
  events: VideoJobEvent[];
  result?: VideoJob;
  /** Set when makeVideo itself threw (e.g. the job record couldn't be saved). */
  crash?: string;
}

interface Registry {
  jobs: Map<string, LiveJob>;
  /** Renders are heavy, so jobs run one after another. */
  queue: Promise<void>;
}

const KEEP_JOBS = 50;
const holder = globalThis as typeof globalThis & { shikoVideoJobs?: Registry };
const registry: Registry = (holder.shikoVideoJobs ??= { jobs: new Map(), queue: Promise.resolve() });

/** Queues a video job and returns its id at once; the page follows it with findVideoJob. */
export function startVideoJob(request: MakeVideoRequest): string {
  const maker = videoMaker();
  const live: LiveJob = { id: randomUUID(), request, queuedAt: new Date().toISOString(), status: "queued", events: [] };
  registry.jobs.set(live.id, live);
  forgetOldJobs();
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
    const onEvent = (event: VideoJobEvent) => {
      live.events.push(event);
      live.status = event.type;
    };
    const made = await maker.makeVideo(live.request, { jobId: live.id, onEvent });
    live.result = made.job;
    live.status = made.job.status;
  } catch (error) {
    live.status = "failed";
    live.crash = error instanceof Error ? error.message : String(error);
  }
}

function liveView(live: LiveJob): JobView {
  if (live.result) return toJobView(live.result, live.queuedAt);

  const rendering = live.events.find((event) => event.type === "rendering");
  const snapshot: VideoJob = {
    id: live.id,
    status: live.status,
    createdAt: live.queuedAt,
    request: live.request,
    events: live.events,
    styleId: rendering?.styleId,
    styleChosenBy: rendering?.styleChosenBy,
    error: live.crash ? { step: "rendering", message: live.crash } : undefined,
  };
  return toJobView(snapshot, live.queuedAt);
}

function forgetOldJobs(): void {
  for (const [id, job] of registry.jobs) {
    if (registry.jobs.size <= KEEP_JOBS) return;
    if (job.result || job.crash) registry.jobs.delete(id);
  }
}
