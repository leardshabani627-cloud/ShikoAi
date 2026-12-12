"use client";
import { useEffect, useState } from "react";
import { fetchCaption } from "./api-client";
import { copyText } from "./copy-text";

export interface CaptionCopy {
  /** True for 2.5 s after a copy worked. */
  copied: boolean;
  /** The browser wouldn't copy: show `caption` to copy by hand. */
  failed: boolean;
  caption?: string;
  copy(): Promise<void>;
}

/**
 * Copy caption: the text is fetched as soon as the video is shown, so a click copies at once while the page
 * still has the focus (the clipboard refuses an unfocused page). A refused copy never throws; it sets `failed`.
 */
export function useCaptionCopy(captionUrl: string | undefined): CaptionCopy {
  const [copied, setCopied] = useState(false);
  const [caption, setCaption] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!captionUrl) return;
    let current = true;
    void fetchCaption(captionUrl).then((text) => current && setCaption(text));
    return () => {
      current = false;
    };
  }, [captionUrl]);

  const copy = async () => {
    const text = caption ?? (captionUrl && (await fetchCaption(captionUrl)));
    if (!text) return;
    const ok = await copyText(text);
    setFailed(!ok);
    if (!ok) return setCaption(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return { copied, failed, caption, copy };
}
