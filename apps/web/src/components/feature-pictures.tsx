"use client";
import Image from "next/image";
import { useRef } from "react";
import { FEATURE_CAPTION, FEATURE_PEAKS, FEATURE_SCENES } from "@/lib/feature-media";
import { SHOWCASE, showcaseFile } from "@/lib/showcase";
import { useMessages } from "@/lib/ui-language";
import { usePlayWhileVisible } from "@/lib/use-play-while-visible";

const frame = "rounded-[28px] border border-white/10 bg-panel shadow-[0_40px_90px_-40px_rgb(0_0_0/0.95)]";

/** The real caption of a made video: description, hashtags and sources, as the post text. */
export function FactsPicture() {
  return (
    <div className={`${frame} w-full max-w-md p-5 text-left text-sm leading-relaxed sm:p-6`}>
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        <span aria-hidden className="size-2 rounded-full bg-ok" />
        caption.txt
      </p>
      <div className="flex flex-col gap-1.5 break-words">
        {FEATURE_CAPTION.split("\n").filter((line) => line.trim()).map((line) => (
          <CaptionLine key={line} line={line} />
        ))}
      </div>
    </div>
  );
}

function CaptionLine({ line }: { line: string }) {
  if (line.startsWith("#")) return <p className="font-medium text-accent">{line}</p>;
  if (line.startsWith("- ")) return <p className="truncate pl-3 text-xs text-muted">{line.slice(2)}</p>;
  if (line.endsWith(":")) return <p className="mt-1 font-semibold text-ink">{line}</p>;
  return <p className="text-ink/85">{line}</p>;
}

/** A made video playing in a phone frame: the voice's words appear as captions. */
export function VoicePicture() {
  const clip = useRef<HTMLVideoElement>(null);
  usePlayWhileVisible(clip, 0.4);
  const video = SHOWCASE[1] ?? SHOWCASE[0];
  if (!video) return null;
  return (
    <div className={`${frame} w-56 overflow-hidden p-1.5 sm:w-64`}>
      <video
        ref={clip}
        src={showcaseFile(video, "preview")}
        poster={showcaseFile(video, "poster")}
        muted
        loop
        playsInline
        preload="none"
        aria-label={video.title}
        className="aspect-[9/16] w-full rounded-[22px] object-cover"
      />
    </div>
  );
}

/** Four scene stills from the shot check, fanned out. */
export function ScenesPicture() {
  const tilts = ["-rotate-6 translate-y-4", "rotate-2", "-rotate-2", "rotate-6 translate-y-4"];
  return (
    <div className="flex w-full max-w-md justify-center -space-x-6 py-4 sm:-space-x-4">
      {FEATURE_SCENES.map((src, index) => (
        <div key={src} className={`relative aspect-[9/16] w-1/4 overflow-hidden rounded-2xl border border-white/15 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.9)] ${tilts[index]}`}>
          <Image src={src} alt="" fill sizes="(min-width: 640px) 120px, 25vw" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

/** The soundtrack's real loudness shape, with the level it is mixed to. */
export function SoundPicture() {
  const t = useMessages();
  return (
    <div className={`${frame} flex w-full max-w-md flex-col gap-5 p-6`}>
      <div aria-hidden className="flex h-28 items-center gap-[3px]">
        {FEATURE_PEAKS.map((peak, index) => (
          <span
            key={index}
            className="flex-1 rounded-full bg-[linear-gradient(180deg,#8b7cf6,#5b8def)]"
            style={{ height: `${Math.max(6, peak * 100)}%`, opacity: 0.45 + peak * 0.55 }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">{t.landing.features.mix}</span>
        <span className="rounded-lg bg-white/[0.06] px-2.5 py-1 font-semibold tabular-nums text-ink">−14 LUFS</span>
      </div>
    </div>
  );
}
