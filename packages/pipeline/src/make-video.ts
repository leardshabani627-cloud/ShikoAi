import {
  MakeVideoRequestSchema,
  sceneDataFrom,
  type Copywriter,
  type MakeVideoRequest,
  type Product,
  type ProductImageDownloader,
  type ProductReader,
  type ProductReadResult,
  type VideoJob,
  type VideoJobError,
  type VideoJobEvent,
  type VideoJobStep,
  type VideoJobStore,
  type VideoRenderer,
} from "@shikoai/core";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";

/** Everything makeVideo needs, as ports from core. The composition root passes the real adapters. */
export interface VideoMakerPorts {
  reader: ProductReader;
  copywriter: Copywriter;
  images: ProductImageDownloader;
  renderer: VideoRenderer;
  jobs: VideoJobStore;
  /** Where `<jobId>.mp4`, `<jobId>.json` and the downloaded product image go. */
  outputDir: string;
  newJobId?: () => string;
  now?: () => Date;
}

export interface MakeVideoOptions {
  /** Called for every progress event: scraping, writing, rendering, then done or failed. */
  onEvent?: (event: VideoJobEvent) => void;
  /** A UUID chosen by the caller, e.g. so a web page can follow the job before it ends. */
  jobId?: string;
}

/** The outcome, with the full job record either way. Expected failures never throw. */
export type MadeVideo =
  | { ok: true; job: VideoJob; videoPath: string; jobPath: string }
  | { ok: false; job: VideoJob; jobPath: string; error: VideoJobError };

export interface VideoMaker {
  /** Reads one product page, e.g. so the user can check and edit it before making the video. Never throws. */
  readProduct(url: string): Promise<ProductReadResult>;
  /** Throws only for an invalid request or job id (or when the job record can't be saved). */
  makeVideo(request: MakeVideoRequest, options?: MakeVideoOptions): Promise<MadeVideo>;
  /** The saved record of a finished (done or failed) job, or undefined. */
  findJob(jobId: string): Promise<VideoJob | undefined>;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type EventBody = DistributiveOmit<VideoJobEvent, "jobId" | "at">;

interface JobRun {
  job: VideoJob;
  emit(body: EventBody): void;
  now(): string;
}

/** A product image is tried in the order the scraper ranked them, up to this many. */
const IMAGE_TRIES = 3;

/**
 * Turns a product link into a video: scrape (unless the request brings the edited product) → write
 * copy → (the AI's style unless the user chose one) → download the image → render.
 * Only orchestrates; every step is a port.
 */
export function createVideoMaker(ports: VideoMakerPorts): VideoMaker {
  return {
    readProduct: (url) => ports.reader.read(url),
    findJob: (jobId) => ports.jobs.load(jobId),
    async makeVideo(input, options = {}) {
      const request = MakeVideoRequestSchema.parse(input);
      const jobId = options.jobId === undefined ? undefined : z.uuid().parse(options.jobId);
      const run = startJob(request, { ...ports, newJobId: jobId ? () => jobId : ports.newJobId }, options.onEvent);
      try {
        return await runSteps(run, ports);
      } catch (error) {
        if (run.job.status === "done" || run.job.status === "failed") throw error;
        return failJob(run, ports, { step: currentStep(run.job), message: messageOf(error) });
      }
    },
  };
}

function startJob(request: MakeVideoRequest, ports: VideoMakerPorts, onEvent: MakeVideoOptions["onEvent"]): JobRun {
  const now = () => (ports.now?.() ?? new Date()).toISOString();
  const id = ports.newJobId?.() ?? randomUUID();
  const job: VideoJob = { id, status: "queued", createdAt: now(), request, events: [] };

  const emit = (body: EventBody) => {
    const event: VideoJobEvent = { ...body, jobId: id, at: now() };
    if (event.type !== "done" && event.type !== "failed") job.status = event.type;
    job.events.push(event);
    onEvent?.(event);
  };
  return { job, emit, now };
}

async function runSteps(run: JobRun, ports: VideoMakerPorts): Promise<MadeVideo> {
  const { job, emit } = run;
  const { url, lang, platform } = job.request;

  let product = job.request.product;
  if (!product) {
    emit({ type: "scraping", url });
    const read = await ports.reader.read(url);
    if (!read.ok) return failJob(run, ports, { step: "scraping", code: read.error.code, message: read.error.message });
    product = read.product;
  }
  job.product = product;

  emit({ type: "writing", productName: product.name, lang });
  const copy = (job.copy = await ports.copywriter.write({ product, language: lang }));

  const styleId = (job.styleId = job.request.styleId ?? copy.copy.styleId);
  const styleChosenBy = (job.styleChosenBy = job.request.styleId ? "user" : "ai");
  emit({ type: "rendering", styleId, styleChosenBy, platform });

  const imagePath = (job.imagePath = await downloadProductImage(ports, product, job.id));
  const scene = (job.scene = sceneDataFrom(product, copy.copy, pathToFileURL(imagePath).href));
  const outPath = path.join(ports.outputDir, `${job.id}.mp4`);
  job.video = await ports.renderer.render({ styleId, platform, scene, outPath });

  return finishJob(run, ports, job.video.path);
}

/** The first of the product's best images that downloads; the reasons when none does. */
async function downloadProductImage(ports: VideoMakerPorts, product: Product, jobId: string): Promise<string> {
  const problems: string[] = [];
  for (const imageUrl of product.images.slice(0, IMAGE_TRIES)) {
    try {
      return await ports.images.download(imageUrl, { dir: ports.outputDir, baseName: `${jobId}-product` });
    } catch (error) {
      problems.push(messageOf(error));
    }
  }
  throw new Error(`No product image could be downloaded: ${problems.join("; ")}`);
}

async function finishJob(run: JobRun, ports: VideoMakerPorts, videoPath: string): Promise<MadeVideo> {
  run.job.status = "done";
  run.job.finishedAt = run.now();
  run.emit({ type: "done", videoPath });
  const jobPath = await ports.jobs.save(run.job);
  return { ok: true, job: run.job, videoPath, jobPath };
}

async function failJob(run: JobRun, ports: VideoMakerPorts, error: VideoJobError): Promise<MadeVideo> {
  run.job.status = "failed";
  run.job.error = error;
  run.job.finishedAt = run.now();
  run.emit({ type: "failed", error });
  const jobPath = await ports.jobs.save(run.job);
  return { ok: false, job: run.job, jobPath, error };
}

function currentStep(job: VideoJob): VideoJobStep {
  return job.status === "writing" || job.status === "rendering" ? job.status : "scraping";
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
