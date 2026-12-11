"use client";
import { useEffect } from "react";
import type { MyVideo } from "@/lib/my-videos";
import { updateMyVideo } from "@/lib/my-videos-store";
import { useMessages } from "@/lib/ui-language";
import { useVideoJob } from "@/lib/use-video-job";
import { ErrorNote } from "./error-note";
import { MakeProgress } from "./make-progress";
import { Button } from "./ui";
import { VideoResult } from "./video-result";

interface MakingPanelProps {
  video: MyVideo;
  onAgain: () => void;
  onAnother: () => void;
}

/** While the video is made, and after: progress, then the player, or a friendly error. Keeps Your videos in step. */
export function MakingPanel({ video: mine, onAgain, onAnother }: MakingPanelProps) {
  const t = useMessages();
  const { view, error } = useVideoJob(mine.jobId);
  const failure = error ?? (view?.status === "failed" ? view.error : undefined);
  const video = view?.video;

  const status = video ? "done" : failure ? "failed" : "making";
  const title = view?.title;
  useEffect(() => {
    if (!view && !error) return;
    updateMyVideo(mine.jobId, { status, ...(title ? { title } : {}) });
  }, [mine.jobId, status, title, view, error]);

  return (
    <section className="my-auto w-full max-w-lg rounded-3xl border border-line bg-panel/90 p-5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur sm:p-7">
      {view && video ? (
        <VideoResult job={{ ...view, video }} onAgain={onAgain} onAnother={onAnother} />
      ) : failure ? (
        <div className="flex flex-col gap-3">
          <ErrorNote error={failure} />
          <Button onClick={onAgain}>{t.result.again}</Button>
          <Button variant="ghost" onClick={onAnother}>
            {t.result.another}
          </Button>
        </div>
      ) : (
        <MakeProgress job={view} prompt={mine.prompt} />
      )}
    </section>
  );
}
