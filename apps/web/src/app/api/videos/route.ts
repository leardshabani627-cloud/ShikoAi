// POST /api/videos  { prompt, seconds? } → 202 { jobId }
// The video is made in the background, one job at a time; GET /api/videos/<jobId> follows it.
import { VideoRequestSchema } from "@shikoai/core";
import { z } from "zod";
import { apiError, serverErrorResponse } from "@/server/api-response";
import { startVideoJob } from "@/server/video-jobs";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  const parsed = VideoRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("INVALID_INPUT", 400, z.prettifyError(parsed.error));

  try {
    return Response.json({ jobId: startVideoJob(parsed.data) }, { status: 202 });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
