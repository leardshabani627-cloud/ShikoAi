// GET /api/videos/<jobId>/caption → the post text (description, hashtags, sources) as plain text.
import { readFile } from "node:fs/promises";
import { apiError, serverErrorResponse } from "@/server/api-response";
import { findFinishedJob } from "@/server/video-jobs";

export const runtime = "nodejs";

export async function GET(_request: Request, context: RouteContext<"/api/videos/[jobId]/caption">): Promise<Response> {
  const { jobId } = await context.params;
  try {
    const job = await findFinishedJob(jobId);
    if (!job?.captionPath) return apiError("JOB_NOT_FOUND", 404);
    const text = await readFile(job.captionPath, "utf8");
    return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, max-age=3600" } });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
