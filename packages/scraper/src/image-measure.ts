import type { ImageMeasurer } from "./image-picker";
import { readImageSize } from "./image-size";

const HEADER_BYTES = 64 * 1024;
const MEASURE_TIMEOUT_MS = 8_000;

// TODO(security): image URLs come from shop pages; block private and loopback addresses (SSRF)
// before this runs on a server.
/** Reads only the first 64 KB of an image over HTTP to learn its pixel size. */
export const measureImageOverHttp: ImageMeasurer = async (url) => {
  const response = await fetch(url, {
    headers: { Range: `bytes=0-${HEADER_BYTES - 1}` },
    signal: AbortSignal.timeout(MEASURE_TIMEOUT_MS),
  });
  if (!response.ok || !response.body) return null;

  const bytes = await readFirstBytes(response.body, HEADER_BYTES);
  return readImageSize(bytes);
};

async function readFirstBytes(body: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;

  while (length < limit) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    length += value.length;
  }
  await reader.cancel().catch(() => undefined);

  const bytes = new Uint8Array(Math.min(length, limit));
  let offset = 0;
  for (const chunk of chunks) {
    const part = chunk.subarray(0, bytes.length - offset);
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}
