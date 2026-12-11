"use client";
import type { MyVideo } from "@/lib/my-videos";
import { useMessages } from "@/lib/ui-language";
import { ShikoLogo } from "./app-header";
import { MyVideoRow } from "./my-video-row";

interface AppRailProps {
  videos: readonly MyVideo[];
  openId: string | undefined;
  onNew: () => void;
  onOpen: (video: MyVideo) => void;
  onRemove: (jobId: string) => void;
}

/** The sidebar on wide screens: the logo, New video, and the videos made in this browser. */
export function AppRail({ videos, openId, onNew, onOpen, onRemove }: AppRailProps) {
  const t = useMessages();
  return (
    <nav
      aria-label="ShikoAi"
      className="sticky top-7 my-3 ml-3 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 flex-col gap-5 self-start rounded-2xl bg-white/[0.025] p-3 ring-1 ring-white/[0.04] lg:flex"
    >
      <div className="px-2 pt-2">
        <ShikoLogo withName />
      </div>
      <button
        type="button"
        onClick={onNew}
        className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-raise/60 px-3 text-sm font-semibold text-ink transition hover:border-accent/40 hover:bg-raise"
      >
        <span aria-hidden className="grid size-6 place-items-center rounded-lg bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] text-white">
          <svg viewBox="0 0 20 20" className="size-3.5 fill-none stroke-current" strokeWidth={2.2} strokeLinecap="round">
            <path d="M10 4.5v11M4.5 10h11" />
          </svg>
        </span>
        {t.newVideo}
      </button>

      <section aria-labelledby="my-videos" className="flex min-h-0 flex-1 flex-col">
        <h2 id="my-videos" className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          {t.myVideos.title}
        </h2>
        {videos.length === 0 ? (
          <p className="px-2 text-sm leading-relaxed text-muted/80">{t.myVideos.empty}</p>
        ) : (
          <ul className="no-scrollbar -mx-1 flex flex-col gap-1 overflow-y-auto px-1 pb-1">
            {videos.map((video) => (
              <MyVideoRow key={video.jobId} video={video} active={video.jobId === openId} onOpen={onOpen} onRemove={onRemove} />
            ))}
          </ul>
        )}
      </section>
    </nav>
  );
}
