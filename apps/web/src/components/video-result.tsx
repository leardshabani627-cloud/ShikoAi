"use client";
import type { JobView } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { Button } from "./ui";

interface VideoResultProps {
  job: JobView & { video: NonNullable<JobView["video"]> };
  onRemake: () => void;
  onStartOver: () => void;
}

/** The finished video: player, slogan, download, and ways to go again. */
export function VideoResult({ job, onRemake, onStartOver }: VideoResultProps) {
  const t = useMessages();
  const { video } = job;
  const styleName = job.styleId ? t.style.names[job.styleId] : "";

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold tracking-tight">{t.result.title}</h2>
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl bg-ink" style={{ aspectRatio: `${video.width} / ${video.height}` }}>
        <video src={video.url} controls playsInline autoPlay muted loop className="size-full" />
      </div>

      {job.slogan && <p className="text-center text-lg font-semibold leading-snug">“{job.slogan}”</p>}
      <p className="text-center text-sm text-muted">
        {t.result.styleBy(styleName, job.styleChosenBy === "ai")} · {t.platform.labels[job.platform]} · {Math.round(video.durationSeconds)} s
      </p>
      {job.copyByModel === false && <p className="rounded-xl bg-paper p-3 text-sm text-muted">{t.result.fallbackNote}</p>}

      <a
        href={video.downloadUrl}
        download
        className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-base font-semibold text-white transition hover:bg-accent/90 active:scale-[0.99]"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current">
          <path d="M10 2a1 1 0 0 1 1 1v8.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L9 11.6V3a1 1 0 0 1 1-1ZM4 15a1 1 0 0 1 1 1v1h10v-1a1 1 0 1 1 2 0v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" />
        </svg>
        {t.result.download}
      </a>
      <Button variant="secondary" onClick={onRemake}>
        {t.make.remake}
      </Button>
      <Button variant="ghost" onClick={onStartOver}>
        {t.make.another}
      </Button>
    </div>
  );
}
