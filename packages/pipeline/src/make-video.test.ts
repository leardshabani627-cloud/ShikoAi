import type {
  CopyResult,
  Product,
  ProductImageDownloader,
  ProductReadResult,
  VideoJob,
  VideoJobEvent,
  VideoRenderRequest,
} from "@shikoai/core";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createVideoMaker, type VideoMakerPorts } from "./make-video";

const JOB_ID = "5b6f2c1e-8a3d-4f7b-9c2e-1d4a6b8c0e2f";
/** Where the renderer is told to write, joined the way the pipeline joins it on this OS. */
const VIDEO_PATH = path.join("/out", `${JOB_ID}.mp4`);
const request = { url: "https://shop.example.com/products/runner", platform: "tiktok", lang: "sq" } as const;

const product: Product = {
  url: request.url,
  name: "Tree Runner NZ",
  price: 70,
  currency: "USD",
  images: ["https://cdn.example.com/broken.jpg", "https://cdn.example.com/runner.jpg"],
  description: "A light everyday sneaker.",
};

const copy: CopyResult = {
  copy: { slogan: "Rehati në çdo hap", shortDescription: "Atlete të lehta.", styleId: "clean", brandColor: "#2D6A4F" },
  source: "model",
  attempts: 1,
  problems: [],
  model: "gemini-3.6-flash",
};

/** Fake ports: the first image fails to download, the second works; the renderer and store record calls. */
function fakePorts(read: ProductReadResult = { ok: true, product, fromCache: false }) {
  const saved: VideoJob[] = [];
  const download = vi.fn<ProductImageDownloader["download"]>(async (imageUrl, { dir, baseName }) => {
    if (imageUrl.includes("broken")) throw new Error("Image download failed (404)");
    return `${dir}/${baseName}.jpg`;
  });
  const render = vi.fn(async ({ outPath }: VideoRenderRequest) => ({
    path: outPath, width: 1080, height: 1920, durationSeconds: 12, fps: 30, sizeBytes: 3_800_000,
  }));
  const ports: VideoMakerPorts = {
    reader: { read: vi.fn(async () => read) },
    copywriter: { write: vi.fn(async () => copy) },
    images: { download },
    renderer: { render },
    jobs: {
      save: vi.fn(async (job: VideoJob) => (saved.push(structuredClone(job)), `/out/${job.id}.json`)),
      load: vi.fn(async (jobId: string) => saved.find((job) => job.id === jobId)),
    },
    outputDir: "/out",
    newJobId: () => JOB_ID,
    now: () => new Date("2026-11-24T10:00:00Z"),
  };
  return { ports, render, download, saved };
}

async function make(ports: VideoMakerPorts, styleId?: "bold") {
  const events: VideoJobEvent[] = [];
  const result = await createVideoMaker(ports).makeVideo({ ...request, styleId }, { onEvent: (event) => events.push(event) });
  return { result, events, types: events.map((event) => event.type) };
}

describe("makeVideo", () => {
  it("scrapes, writes, renders with the AI's style and reports each step", async () => {
    const { ports, render } = fakePorts();
    const { result, types, events } = await make(ports);

    expect(types).toEqual(["scraping", "writing", "rendering", "done"]);
    expect(events[2]).toMatchObject({ styleId: "clean", styleChosenBy: "ai", platform: "tiktok", jobId: JOB_ID });
    expect(result).toMatchObject({ ok: true, videoPath: VIDEO_PATH, jobPath: `/out/${JOB_ID}.json` });
    expect(render).toHaveBeenCalledWith(expect.objectContaining({ styleId: "clean", platform: "tiktok", outPath: VIDEO_PATH }));
  });

  it("renders from the downloaded local image, trying the next image when one fails", async () => {
    const { ports, render, download } = fakePorts();
    await make(ports);

    expect(download).toHaveBeenCalledTimes(2);
    const scene = render.mock.calls[0]?.[0].scene;
    expect(scene).toMatchObject({ name: "Tree Runner NZ", price: 70, currency: "USD", slogan: "Rehati në çdo hap", brandColor: "#2D6A4F" });
    expect(scene?.imageUrl).toMatch(/^file:\/\/.*\/out\/5b6f2c1e-8a3d-4f7b-9c2e-1d4a6b8c0e2f-product\.jpg$/);
  });

  it("uses the style the user chose over the AI's", async () => {
    const { ports, render } = fakePorts();
    const { events } = await make(ports, "bold");

    expect(events[2]).toMatchObject({ styleId: "bold", styleChosenBy: "user" });
    expect(render.mock.calls[0]?.[0].styleId).toBe("bold");
  });

  it("saves the job JSON with every input: request, product, copy, style, image, scene, video and events", async () => {
    const { ports, saved } = fakePorts();
    await make(ports);

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: JOB_ID,
      status: "done",
      request,
      product,
      copy,
      styleId: "clean",
      styleChosenBy: "ai",
      imagePath: `/out/${JOB_ID}-product.jpg`,
      video: { path: VIDEO_PATH, width: 1080, height: 1920 },
    });
    expect(saved[0]?.events.map((event) => event.type)).toEqual(["scraping", "writing", "rendering", "done"]);
  });

  it("stops at a typed scraping error, says so in a failed event, and still saves the job", async () => {
    const blocked = { ok: false as const, error: { code: "BLOCKED" as const, message: "The shop refused", url: request.url } };
    const { ports, render, saved } = fakePorts(blocked);
    const { result, types } = await make(ports);

    expect(types).toEqual(["scraping", "failed"]);
    expect(result).toMatchObject({ ok: false, error: { step: "scraping", code: "BLOCKED", message: "The shop refused" } });
    expect(render).not.toHaveBeenCalled();
    expect(saved[0]).toMatchObject({ status: "failed", error: { step: "scraping", code: "BLOCKED" } });
  });

  it("never throws when rendering fails: the job ends as failed while rendering", async () => {
    const { ports } = fakePorts();
    ports.renderer.render = vi.fn(async () => Promise.reject(new Error("hyperframes check found clipped text")));
    const { result, types } = await make(ports);

    expect(types).toEqual(["scraping", "writing", "rendering", "failed"]);
    expect(result).toMatchObject({ ok: false, error: { step: "rendering", message: "hyperframes check found clipped text" } });
  });

  it("fails while rendering when no product image downloads", async () => {
    const { ports } = fakePorts({ ok: true, fromCache: true, product: { ...product, images: ["https://cdn.example.com/broken.jpg"] } });
    const { result } = await make(ports);

    expect(result).toMatchObject({ ok: false, error: { step: "rendering", message: expect.stringContaining("No product image") } });
  });

  it("refuses an invalid request before doing anything", async () => {
    const { ports } = fakePorts();
    const maker = createVideoMaker(ports);

    await expect(maker.makeVideo({ ...request, url: "not a link" })).rejects.toThrow();
    expect(ports.reader.read).not.toHaveBeenCalled();
  });
});

describe("makeVideo from an edited product", () => {
  it("skips scraping and renders the product as the user edited it", async () => {
    const { ports, render } = fakePorts();
    const edited = { ...product, name: "Tree Runner (edited)", price: 65, images: ["https://cdn.example.com/runner.jpg"] };
    const events: VideoJobEvent[] = [];

    const result = await createVideoMaker(ports).makeVideo({ ...request, product: edited }, { onEvent: (event) => events.push(event) });

    expect(events.map((event) => event.type)).toEqual(["writing", "rendering", "done"]);
    expect(ports.reader.read).not.toHaveBeenCalled();
    expect(ports.copywriter.write).toHaveBeenCalledWith({ product: edited, language: "sq" });
    expect(render.mock.calls[0]?.[0].scene).toMatchObject({ name: "Tree Runner (edited)", price: 65 });
    expect(result.job.request.product).toEqual(edited);
  });

  it("uses the job id the caller chose, and refuses one that is not a UUID", async () => {
    const { ports } = fakePorts();
    const jobId = "0f8fad5b-d9cb-469f-a165-70867728950e";

    const result = await createVideoMaker(ports).makeVideo(request, { jobId });

    expect(result.job.id).toBe(jobId);
    await expect(createVideoMaker(ports).makeVideo(request, { jobId: "../../etc" })).rejects.toThrow();
  });

  it("reads a product on its own, for the user to check first", async () => {
    const { ports } = fakePorts();

    expect(await createVideoMaker(ports).readProduct(request.url)).toEqual({ ok: true, product, fromCache: false });
  });
});
