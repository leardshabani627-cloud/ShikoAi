"use client";
import { useEffect, useState } from "react";
import { startVideo } from "@/lib/api-client";
import type { ApiError } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { useVideoJob } from "@/lib/use-video-job";
import { ErrorNote } from "./error-note";
import { MakeProgress } from "./make-progress";
import { PromptStep } from "./prompt-step";
import { Button } from "./ui";
import { VideoResult } from "./video-result";

interface Made {
  jobId: string;
  prompt: string;
  seconds: number;
}

/** The whole flow on one page: prompt → progress → video and caption. */
export function ShikoFlow() {
  const [made, setMade] = useState<Made>();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<ApiError>();

  const make = async (prompt: string, seconds: number) => {
    setStarting(true);
    setError(undefined);
    const result = await startVideo({ prompt, seconds });
    setStarting(false);
    if (!result.ok) return setError(result.error);
    setMade({ jobId: result.value, prompt, seconds });
  };

  useEffect(() => {
    if (made) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [made]);

  if (!made) return <PromptStep starting={starting} error={error} onMake={make} />;
  return <MakingPanel made={made} onAgain={() => make(made.prompt, made.seconds)} onAnother={() => setMade(undefined)} />;
}

/** While the video is made, and after: progress, then the player, or a friendly error. */
function MakingPanel({ made, onAgain, onAnother }: { made: Made; onAgain: () => void; onAnother: () => void }) {
  const t = useMessages();
  const { view, error } = useVideoJob(made.jobId);
  const failure = error ?? (view?.status === "failed" ? view.error : undefined);
  const video = view?.video;

  return (
    <section className="my-auto w-full max-w-md rounded-3xl border border-line bg-panel/90 p-5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] backdrop-blur sm:p-6">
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
        <MakeProgress job={view} prompt={made.prompt} />
      )}
    </section>
  );
}
