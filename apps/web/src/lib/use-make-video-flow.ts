"use client";
// The page's two halves: reading (and editing) the product, then making the video from it.
import type { CopyLanguage, Platform, StyleId } from "@shikoai/core";
import { useState } from "react";
import { readProduct, startVideo } from "./api-client";
import type { ApiError } from "./job-view";
import { productLinkFrom } from "./product-link";
import { draftFrom, productFrom, type DraftField, type ProductDraft } from "./product-draft";

export function useProductReading() {
  const [link, setLink] = useState("");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [draft, setDraft] = useState<ProductDraft>();

  const read = async () => {
    const url = productLinkFrom(link);
    if (!url) return setError({ code: "INVALID_URL" });

    setReading(true);
    setError(undefined);
    const result = await readProduct(url);
    setReading(false);
    if (!result.ok) return setError(result.error);
    setDraft(draftFrom(result.value));
  };

  const reset = () => {
    setLink("");
    setDraft(undefined);
    setError(undefined);
  };

  return { link, setLink, reading, error, draft, setDraft, read, reset };
}

/** A style id, or "ai" to let the copywriter pick. */
export type StyleChoice = StyleId | "ai";

export interface MakeOptions {
  style: StyleChoice;
  platform: Platform;
  lang: CopyLanguage;
}

export function useVideoMaking() {
  const [jobId, setJobId] = useState<string>();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [invalid, setInvalid] = useState<DraftField[]>([]);

  /** Checks the edited product, then starts the job. Returns false when a field needs fixing. */
  const make = async (draft: ProductDraft, options: MakeOptions): Promise<boolean> => {
    const checked = productFrom(draft);
    setInvalid(checked.ok ? [] : checked.fields);
    if (!checked.ok) return false;

    setStarting(true);
    setError(undefined);
    const styleId = options.style === "ai" ? undefined : options.style;
    const result = await startVideo({ url: draft.url, platform: options.platform, lang: options.lang, styleId, product: checked.product });
    setStarting(false);
    if (result.ok) setJobId(result.value);
    else setError(result.error);
    return true;
  };

  const clear = () => {
    setJobId(undefined);
    setError(undefined);
  };

  return { jobId, starting, error, invalid, make, clear };
}
