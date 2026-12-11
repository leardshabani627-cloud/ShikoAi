"use client";
import { useState } from "react";
import { useFollowMyVideos } from "@/lib/follow-my-videos";
import { resumable, type MyVideo } from "@/lib/my-videos";
import { removeMyVideo, useMyVideos } from "@/lib/my-videos-store";
import { AppHeader } from "./app-header";
import { AppRail } from "./app-rail";
import { ShikoFlow } from "./shiko-flow";
import { SiteFooter } from "./site-footer";

interface Choice {
  /** Bumped by "New video", so the prompt starts empty. */
  round: number;
  open?: MyVideo;
  /** Until the user picks something, the page reopens a video that was still being made. */
  decided: boolean;
}

/**
 * The frame of the page: a dark stage with a soft glow, the rail on wide screens (new video, Your videos),
 * the header and the flow. The rail opens any video made in this browser, finished or still being made.
 */
export function AppShell() {
  const videos = useMyVideos();
  const [choice, setChoice] = useState<Choice>({ round: 0, decided: false });
  const open = choice.decided ? choice.open : resumable(videos);
  useFollowMyVideos(videos, open?.jobId);

  const startNew = () => setChoice((current) => ({ round: current.round + 1, decided: true }));
  const openVideo = (video: MyVideo) => setChoice((current) => ({ ...current, decided: true, open: video }));
  const remove = (jobId: string) => {
    removeMyVideo(jobId);
    if (jobId === open?.jobId) startNew();
  };

  return (
    <div className="min-h-dvh bg-deep lg:p-4">
      <div className="relative isolate flex min-h-dvh overflow-clip bg-night lg:min-h-[calc(100dvh-2rem)] lg:rounded-[28px] lg:shadow-2xl lg:ring-1 lg:ring-white/[0.06]">
        <StageGlow />
        <AppRail videos={videos} openId={open?.jobId} onNew={startNew} onOpen={openVideo} onRemove={remove} />
        <div className="flex min-w-0 flex-1 flex-col px-4 sm:px-8">
          <AppHeader onMake={open ? undefined : focusPrompt} />
          <main className="flex flex-1 flex-col items-center pb-8">
            <ShikoFlow key={choice.round} open={open} onOpen={openVideo} onAnother={startNew} />
          </main>
          <SiteFooter />
        </div>
      </div>
    </div>
  );
}

/** The header's "Make a video": back to the top, cursor in the prompt bar. */
function focusPrompt() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.getElementById("prompt")?.focus({ preventScroll: true });
}

function StageGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute left-1/2 top-[8%] h-[28rem] w-[40rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(60_80_150/0.28),transparent)]" />
    </div>
  );
}
