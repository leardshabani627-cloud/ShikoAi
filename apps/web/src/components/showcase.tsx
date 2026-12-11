"use client";
import { useEffect, useRef, useState } from "react";
import { SHOWCASE, showcaseFile, type ShowcaseVideo } from "@/lib/showcase";
import { useMessages } from "@/lib/ui-language";
import { ShowcasePlayer } from "./showcase-player";

/** "Made with ShikoAi": three real videos that play silently while in view; a tap opens the full video with sound. */
export function Showcase({ onUse }: { onUse: (prompt: string) => void }) {
  const t = useMessages();
  const [open, setOpen] = useState<ShowcaseVideo>();

  return (
    <section id="showcase" aria-labelledby="showcase-title" className="w-full max-w-4xl scroll-mt-6 pb-6 pt-20">
      <div className="text-center">
        <h2 id="showcase-title" className="bg-[linear-gradient(180deg,#ffffff_30%,#9aa3bf)] bg-clip-text text-3xl font-semibold tracking-[-0.02em] text-transparent sm:text-4xl">
          {t.showcase.title}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">{t.showcase.hint}</p>
      </div>
      <ul className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
        {SHOWCASE.map((video) => (
          <li key={video.id} className="w-[62%] shrink-0 snap-center sm:w-auto">
            <ShowcaseTile video={video} onOpen={() => setOpen(video)} />
          </li>
        ))}
      </ul>
      <ShowcasePlayer
        video={open}
        onClose={() => setOpen(undefined)}
        onUse={(prompt) => {
          setOpen(undefined);
          // After the dialog has closed (closing hands focus back to the tile), so the prompt box keeps the focus.
          window.setTimeout(() => onUse(prompt), 0);
        }}
      />
    </section>
  );
}

/** Plays a silent preview while at least half of it is on screen (never when the viewer asked for less motion). */
function usePlayWhileVisible(ref: React.RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const video = ref.current;
    if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watcher = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? video.play().catch(() => undefined) : video.pause()),
      { threshold: 0.5 },
    );
    watcher.observe(video);
    return () => watcher.disconnect();
  }, [ref]);
}

function ShowcaseTile({ video, onOpen }: { video: ShowcaseVideo; onOpen: () => void }) {
  const t = useMessages();
  const preview = useRef<HTMLVideoElement>(null);
  usePlayWhileVisible(preview);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t.showcase.play(video.title)}
      className="group relative block aspect-[9/16] w-full overflow-hidden rounded-[22px] bg-raise text-left shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_-25px_rgb(139_124_246/0.45)] hover:ring-white/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      <video
        ref={preview}
        src={showcaseFile(video, "preview")}
        poster={showcaseFile(video, "poster")}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        tabIndex={-1}
        className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.03]"
      />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgb(6_10_22/0.92))]" />
      <span aria-hidden className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/15 text-white opacity-0 ring-1 ring-white/30 backdrop-blur-md transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <svg viewBox="0 0 16 16" className="ml-0.5 size-3.5 fill-current">
          <path d="M4.5 3v10l8.5-5z" />
        </svg>
      </span>
      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-4">
        <span className="line-clamp-3 text-[0.95rem] sm:line-clamp-2 font-semibold leading-snug text-white">{video.title}</span>
        <span className="flex items-center gap-1.5 text-xs font-medium text-white/65">
          <span aria-hidden className="size-1.5 rounded-full bg-[linear-gradient(135deg,#5b8def,#8b7cf6)]" />
          {video.seconds} s · 9:16
        </span>
      </span>
    </button>
  );
}
