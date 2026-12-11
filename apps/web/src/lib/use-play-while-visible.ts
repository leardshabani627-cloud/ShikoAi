"use client";
import { useEffect, type RefObject } from "react";

/**
 * Plays a silent clip while enough of it is on screen and pauses it otherwise; never plays when the viewer
 * asked for less motion (the poster stays).
 */
export function usePlayWhileVisible(ref: RefObject<HTMLVideoElement | null>, threshold = 0.5): void {
  useEffect(() => {
    const video = ref.current;
    if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watcher = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? video.play().catch(() => undefined) : video.pause()),
      { threshold },
    );
    watcher.observe(video);
    return () => watcher.disconnect();
  }, [ref, threshold]);
}
