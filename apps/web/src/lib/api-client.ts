// The page's calls to the route handlers. Every call ends in a value or an ApiError; none throws.
import { ProductSchema, type MakeVideoRequest, type Product } from "@shikoai/core";
import { z } from "zod";
import { ERROR_CODES, type ApiError, type JobView } from "./job-view";

export type ApiResult<T> = { ok: true; value: T } | { ok: false; error: ApiError };

const ErrorBodySchema = z.object({ error: z.object({ code: z.enum(ERROR_CODES), detail: z.string().optional() }) });

async function callApi(path: string, init?: RequestInit): Promise<{ status: number; body: unknown } | null> {
  try {
    const response = await fetch(path, { cache: "no-store", ...init });
    return { status: response.status, body: await response.json().catch(() => null) };
  } catch {
    return null;
  }
}

function failure<T>(body: unknown, fallback: ApiError["code"] = "FAILED"): ApiResult<T> {
  const parsed = ErrorBodySchema.safeParse(body);
  return { ok: false, error: parsed.success ? parsed.data.error : { code: fallback } };
}

const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const networkDown = { ok: false, error: { code: "NETWORK" } } as const;

export async function readProduct(url: string): Promise<ApiResult<Product>> {
  const reply = await callApi("/api/products/read", postJson({ url }));
  if (!reply) return networkDown;
  const parsed = z.object({ product: ProductSchema }).safeParse(reply.body);
  return parsed.success ? { ok: true, value: parsed.data.product } : failure(reply.body);
}

/** Starts a video job and returns its id. */
export async function startVideo(request: MakeVideoRequest): Promise<ApiResult<string>> {
  const reply = await callApi("/api/videos", postJson(request));
  if (!reply) return networkDown;
  const parsed = z.object({ jobId: z.uuid() }).safeParse(reply.body);
  return parsed.success ? { ok: true, value: parsed.data.jobId } : failure(reply.body);
}

const JobViewShape = z.looseObject({ id: z.string(), status: z.string() });

export async function fetchJob(jobId: string): Promise<ApiResult<JobView>> {
  const reply = await callApi(`/api/videos/${jobId}`);
  if (!reply) return networkDown;
  // Our own route builds JobView; checking its shape is enough here.
  if (reply.status === 200 && JobViewShape.safeParse(reply.body).success) return { ok: true, value: reply.body as JobView };
  return failure(reply.body, reply.status === 404 ? "JOB_NOT_FOUND" : "FAILED");
}
