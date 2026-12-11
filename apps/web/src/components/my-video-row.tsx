"use client";
import type { MyVideo } from "@/lib/my-videos";
import { useMessages, useUiLanguage } from "@/lib/ui-language";
import { Spinner } from "./ui";

interface MyVideoRowProps {
  video: MyVideo;
  active: boolean;
  onOpen: (video: MyVideo) => void;
  onRemove: (jobId: string) => void;
}

/** One video in the rail: a small 9:16 picture, the title (or prompt) and its state; × takes it off the list. */
export function MyVideoRow({ video, active, onOpen, onRemove }: MyVideoRowProps) {
  const t = useMessages();
  const language = useUiLanguage();
  const label = video.title ?? video.prompt;
  const day = new Intl.DateTimeFormat(language, { day: "numeric", month: "short" }).format(new Date(video.createdAt));

  return (
    <li className="group relative">
      <button
        type="button"
        onClick={() => onOpen(video)}
        aria-current={active ? "page" : undefined}
        aria-label={t.myVideos.open(label)}
        className={`flex w-full items-center gap-3 rounded-xl p-1.5 pr-9 text-left transition ${active ? "bg-accent/10 ring-1 ring-accent/30" : "hover:bg-white/5"}`}
      >
        <VideoThumb video={video} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="line-clamp-2 text-sm font-medium leading-snug text-ink/90">{label}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            {video.status === "making" && <Spinner className="size-3 text-accent" />}
            {video.status === "making" ? t.myVideos.making : video.status === "failed" ? <span className="text-danger/90">{t.myVideos.failed}</span> : day}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => onRemove(video.jobId)}
        aria-label={t.myVideos.remove(label)}
        title={t.myVideos.remove(label)}
        className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted opacity-0 transition hover:bg-white/10 hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-3.5 fill-none stroke-current" strokeWidth={2} strokeLinecap="round">
          <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
        </svg>
      </button>
    </li>
  );
}

function VideoThumb({ video }: { video: MyVideo }) {
  const box = "relative grid aspect-[9/16] w-9 shrink-0 place-items-center overflow-hidden rounded-lg ring-1 ring-white/10";
  if (video.status === "done") {
    return (
      <span className={`${box} bg-black`}>
        <video aria-hidden tabIndex={-1} src={`/api/videos/${video.jobId}/file#t=3`} preload="metadata" muted playsInline className="size-full object-cover" />
      </span>
    );
  }
  if (video.status === "making") return <span aria-hidden className={`${box} bg-[linear-gradient(160deg,#2a3a6e,#3b2f6e)]`}><Spinner className="size-3.5 text-white/80" /></span>;
  return <span aria-hidden className={`${box} bg-raise text-sm font-bold text-danger/80`}>!</span>;
}
