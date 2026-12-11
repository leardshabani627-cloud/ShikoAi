// GET /api/videos/<jobId>/stills/<round>-<index> → one scene still (PNG) from the still check.
import { readFile } from "node:fs/promises";
import { apiError, serverErrorResponse } from "@/server/api-response";
import { findSceneStill } from "@/server/video-jobs";

export const runtime = "nodejs";

export async function GET(_request: Request, context: RouteContext<"/api/videos/[jobId]/stills/[still]">): Promise<Response> {
  const { jobId, still } = await context.params;
  try {
    const file = await findSceneStill(jobId, still);
    if (!file) return apiError("JOB_NOT_FOUND", 404);
    const bytes = await readFile(file);
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600" } });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
