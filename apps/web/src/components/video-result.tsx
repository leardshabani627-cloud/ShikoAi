"use client";
import { useEffect, useRef } from "react";
import type { JobView } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { useCaptionCopy } from "@/lib/use-caption-copy";
import { Button } from "./ui";

interface VideoResultProps {
  job: JobView & { video: NonNullable<JobView["video"]> };
  onAgain: () => void;
  onAnother: () => void;
}

/** The finished video: player, title, Download, Copy caption, and ways to go again. */
export function VideoResult({ job, onAgain, onAnother }: VideoResultProps) {
  const t = useMessages();
  const { video } = job;
  const { copied, failed, caption, copy } = useCaptionCopy(job.captionUrl);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold tracking-tight">{job.title ?? t.result.title}</h2>
      <div className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl bg-black ring-1 ring-white/10" style={{ aspectRatio: `${video.width} / ${video.height}` }}>
        <video src={video.url} controls playsInline autoPlay loop className="size-full" />
      </div>
      <p className="text-center text-sm text-muted">{Math.round(video.durationSeconds)} s · 1080×1920</p>

      <a
        href={video.downloadUrl}
        download
        className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] px-5 text-base font-semibold text-white transition hover:brightness-110 active:scale-[0.99]"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current">
          <path d="M10 2a1 1 0 0 1 1 1v8.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L9 11.6V3a1 1 0 0 1 1-1ZM4 15a1 1 0 0 1 1 1v1h10v-1a1 1 0 1 1 2 0v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" />
        </svg>
        {t.result.download}
      </a>
      {job.captionUrl && (
        <Button variant="secondary" onClick={copy} aria-live="polite">
          {copied ? `✓ ${t.result.copied}` : t.result.copyCaption}
        </Button>
      )}
      {failed && caption && <CaptionToCopy text={caption} note={t.result.copyFailed} />}
      <p className="text-center text-xs text-muted">{t.result.note}</p>
      <Button variant="ghost" onClick={onAnother}>
        {t.result.another}
      </Button>
      <Button variant="ghost" onClick={onAgain} className="-mt-3">
        {t.result.again}
      </Button>
    </div>
  );
}

/** When the browser won't copy: the caption in a box, scrolled into view and selected, so Ctrl+C copies it. */
function CaptionToCopy({ text, note }: { text: string; note: string }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    box.current?.focus();
    box.current?.select();
  }, []);
  return (
    <div className="flex flex-col gap-2">
      <p role="alert" className="text-sm text-muted">
        {note}
      </p>
      <textarea
        ref={box}
        readOnly
        value={text}
        rows={6}
        onFocus={(event) => event.currentTarget.select()}
        className="w-full resize-none rounded-2xl border border-line bg-raise p-3 text-sm leading-relaxed text-ink outline-none focus:border-white/25"
      />
    </div>
  );
}
