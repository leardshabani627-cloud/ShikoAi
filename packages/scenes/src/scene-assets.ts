import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Image types a scene may show, by MIME type and by file extension. */
const IMAGE_EXTENSIONS_BY_TYPE: Readonly<Record<string, string>> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};
const IMAGE_EXTENSIONS = new Set(Object.values(IMAGE_EXTENSIONS_BY_TYPE).concat(".jpeg"));
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 20_000;

export interface AssetOptions {
  /** Accept file: URLs. Only for local samples and tests, never for user input. */
  allowLocalFiles?: boolean;
}

/**
 * Puts one image into `<sceneDir>/assets/<baseName>.<ext>` so the render never fetches anything.
 * Returns the path relative to the scene folder, e.g. "assets/product.jpg".
 */
export async function bringImageIntoScene(
  imageUrl: string,
  sceneDir: string,
  baseName: string,
  options: AssetOptions = {},
): Promise<string> {
  const url = new URL(imageUrl);
  await mkdir(path.join(sceneDir, "assets"), { recursive: true });

  if (url.protocol === "file:") return copyLocalImage(url, sceneDir, baseName, options);
  if (url.protocol === "http:" || url.protocol === "https:") {
    return `assets/${await fetchImageInto(url, path.join(sceneDir, "assets"), baseName)}`;
  }
  throw new Error(`Unsupported image URL scheme: ${url.protocol}`);
}

/**
 * Downloads an http(s) image into `<dir>/<baseName>.<ext>` (the extension from its type), refusing
 * anything that isn't an image or is over 15 MB. Returns the file's absolute path.
 */
export async function downloadImage(imageUrl: string, dir: string, baseName: string): Promise<string> {
  const url = new URL(imageUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`Only http(s) images can be downloaded, not ${url.protocol}`);
  }
  await mkdir(dir, { recursive: true });
  return path.resolve(dir, await fetchImageInto(url, dir, baseName));
}

async function copyLocalImage(
  url: URL,
  sceneDir: string,
  baseName: string,
  options: AssetOptions,
): Promise<string> {
  if (!options.allowLocalFiles) throw new Error("file: image URLs are not allowed here");

  const source = fileURLToPath(url);
  const extension = path.extname(source).toLowerCase();
  if (!IMAGE_EXTENSIONS.has(extension)) throw new Error(`Not an image file: ${source}`);

  const sourceStat = await stat(source);
  if (sourceStat.size > MAX_IMAGE_BYTES) throw new Error(`Image is larger than 15 MB: ${source}`);

  const relative = `assets/${baseName}${extension}`;
  await copyFile(source, path.join(sceneDir, relative));
  return relative;
}

// TODO(security): before user-supplied URLs reach this, block private and loopback addresses (SSRF).
/** Fetches the image into `<dir>/<baseName>.<ext>` and returns the file name. */
async function fetchImageInto(url: URL, dir: string, baseName: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Image download failed (${response.status}): ${url.href}`);

  const mimeType = (response.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  const extension = IMAGE_EXTENSIONS_BY_TYPE[mimeType];
  if (!extension) throw new Error(`Not a supported image type (${mimeType || "none"}): ${url.href}`);

  const declaredBytes = Number(response.headers.get("content-length") ?? 0);
  if (declaredBytes > MAX_IMAGE_BYTES) throw new Error(`Image is larger than 15 MB: ${url.href}`);

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error(`Image is larger than 15 MB: ${url.href}`);

  const fileName = `${baseName}${extension}`;
  await writeFile(path.join(dir, fileName), bytes);
  return fileName;
}
