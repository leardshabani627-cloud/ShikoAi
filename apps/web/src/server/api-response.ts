import type { ApiError, ErrorCode } from "@/lib/job-view";
import { SetupError } from "./video-maker";

/** An error the page explains by its code. */
export function apiError(code: ErrorCode, status: number, detail?: string): Response {
  const error: ApiError = detail ? { code, detail } : { code };
  return Response.json({ ok: false, error }, { status, headers: { "Cache-Control": "no-store" } });
}

/** A thrown error as a response: a missing key is SETUP, anything else FAILED. Logged on the server. */
export function serverErrorResponse(error: unknown): Response {
  if (error instanceof SetupError) return apiError("SETUP", 503, error.message);
  console.error(error);
  return apiError("FAILED", 500, error instanceof Error ? error.message : String(error));
}
