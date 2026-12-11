// GET /api/videos/<jobId> → the job's steps, title, and video and caption links (JobView).
import { apiError, serverErrorResponse } from "@/server/api-response";
import { findVideoJob } from "@/server/video-jobs";

export const runtime = "nodejs";

export async function GET(_request: Request, context: RouteContext<"/api/videos/[jobId]">): Promise<Response> {
  const { jobId } = await context.params;
  try {
    const view = await findVideoJob(jobId);
    if (!view) return apiError("JOB_NOT_FOUND", 404);
    return Response.json(view, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
