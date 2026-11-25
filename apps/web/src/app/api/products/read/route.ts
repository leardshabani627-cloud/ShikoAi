// POST /api/products/read  { url } → { ok: true, product } | { ok: false, error: { code, detail } }
import { z } from "zod";
import { productLinkFrom } from "@/lib/product-link";
import { apiError, serverErrorResponse } from "@/server/api-response";
import { videoMaker } from "@/server/video-maker";

export const runtime = "nodejs";

const BodySchema = z.object({ url: z.string() });

export async function POST(request: Request): Promise<Response> {
  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError("INVALID_INPUT", 400);
  const url = productLinkFrom(body.data.url);
  if (!url) return apiError("INVALID_URL", 400);

  try {
    const read = await videoMaker().readProduct(url);
    if (!read.ok) return apiError(read.error.code, 422, read.error.message);
    return Response.json({ ok: true, product: read.product });
  } catch (error) {
    return serverErrorResponse(error);
  }
}
