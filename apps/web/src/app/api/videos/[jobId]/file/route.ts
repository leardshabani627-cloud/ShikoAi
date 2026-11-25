// GET /api/videos/<jobId>/file[?download=1] → the MP4, with byte ranges so phones can play and seek it.
import { readFile } from "node:fs/promises";
import { apiError, serverErrorResponse } from "@/server/api-response";
import { findFinishedJob } from "@/server/video-jobs";

export const runtime = "nodejs";

export async function GET(request: Request, context: RouteContext<"/api/videos/[jobId]/file">): Promise<Response> {
  const { jobId } = await context.params;
  try {
    const job = await findFinishedJob(jobId);
    if (!job?.video) return apiError("JOB_NOT_FOUND", 404);

    const bytes = await readFile(job.video.path);
    const headers = new Headers({ "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" });
    if (new URL(request.url).searchParams.has("download")) {
      headers.set("Content-Disposition", `attachment; filename="${downloadName(job.product?.name, job.request.platform)}"`);
    }
    return rangeResponse(bytes, request.headers.get("range"), headers);
  } catch (error) {
    return serverErrorResponse(error);
  }
}

/** The whole file, or the asked byte range as 206 (Safari asks for ranges before it plays). */
function rangeResponse(bytes: Buffer, range: string | null, headers: Headers): Response {
  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) {
    headers.set("Content-Length", String(bytes.length));
    return new Response(new Uint8Array(bytes), { status: 200, headers });
  }

  const start = match[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1;
  if (start > end || start >= bytes.length) {
    headers.set("Content-Range", `bytes */${bytes.length}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${bytes.length}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: 206, headers });
}

/** e.g. "shikoai-lavazza-top-class-tiktok.mp4": plain ASCII, safe in a header. */
function downloadName(productName: string | undefined, platform: string): string {
  const slug = (productName ?? "video")
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 40)
    .replace(/-+$/, "");
  return `shikoai-${slug || "video"}-${platform}.mp4`;
}
