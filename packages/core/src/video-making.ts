import type { Platform } from "./platform";
import type { SceneData } from "./scene-data";
import type { StyleId } from "./style";
import type { RenderedVideoFile, VideoJob } from "./video-job";

/** Port: saves a product image as a local file, so rendering never fetches anything. */
export interface ProductImageDownloader {
  /** Saves `imageUrl` as `<dir>/<baseName>.<ext>` and returns the file's absolute path. Throws on failure. */
  download(imageUrl: string, target: { dir: string; baseName: string }): Promise<string>;
}

export interface VideoRenderRequest {
  styleId: StyleId;
  platform: Platform;
  /** What the scene shows. Its image is a local file: URL. */
  scene: SceneData;
  outPath: string;
}

/** Port: renders and checks one MP4. Throws on failure. */
export interface VideoRenderer {
  render(request: VideoRenderRequest): Promise<RenderedVideoFile>;
}

/** Port: keeps a job's record (the JSON next to the MP4). */
export interface VideoJobStore {
  /** Saves the record and returns where it was saved. */
  save(job: VideoJob): Promise<string>;
  /** The saved record of a finished job, or undefined when there is none. */
  load(jobId: string): Promise<VideoJob | undefined>;
}
