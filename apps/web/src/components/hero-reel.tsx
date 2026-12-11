"use client";
import { useRef } from "react";
import { SHOWCASE, showcaseFile, type ShowcaseVideo } from "@/lib/showcase";
import { usePlayWhileVisible } from "@/lib/use-play-while-visible";

/**
 * The hero's moving background: the three real showcase montages side by side (one on phones), darkened so
 * the headline reads. Posters show first and stay when the viewer asked for less motion.
 */
export function HeroReel() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-night">
      <div className="absolute inset-0 grid grid-cols-1 gap-1 sm:grid-cols-3">
        {SHOWCASE.map((video, index) => (
          <ReelClip key={video.id} video={video} className={index === 0 ? "" : "hidden sm:block"} />
        ))}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_16_34/0.72)_0%,rgb(10_16_34/0.6)_35%,rgb(10_16_34/0.82)_75%,#0a1022_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(10_16_34/0.55)_0%,transparent_70%)]" />
    </div>
  );
}

function ReelClip({ video, className }: { video: ShowcaseVideo; className: string }) {
  const clip = useRef<HTMLVideoElement>(null);
  usePlayWhileVisible(clip, 0.2);
  return (
    <video
      ref={clip}
      src={showcaseFile(video, "preview")}
      poster={showcaseFile(video, "poster")}
      muted
      loop
      playsInline
      preload="none"
      tabIndex={-1}
      className={`size-full object-cover ${className}`}
    />
  );
}
