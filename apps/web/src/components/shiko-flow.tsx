"use client";
import { useEffect, useState } from "react";
import { startVideo } from "@/lib/api-client";
import type { ApiError } from "@/lib/job-view";
import type { MyVideo } from "@/lib/my-videos";
import { saveMyVideo } from "@/lib/my-videos-store";
import { MakingPanel } from "./making-panel";
import { PromptStep } from "./prompt-step";

interface ShikoFlowProps {
  /** The video shown, being made or made; none shows the prompt. */
  open: MyVideo | undefined;
  onOpen: (video: MyVideo) => void;
  onAnother: () => void;
}

/** The whole flow on one page: prompt → progress → video and caption. Each new video joins Your videos. */
export function ShikoFlow({ open, onOpen, onAnother }: ShikoFlowProps) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<ApiError>();

  const make = async (prompt: string, seconds: number) => {
    setStarting(true);
    setError(undefined);
    const result = await startVideo({ prompt, seconds });
    setStarting(false);
    if (!result.ok) return setError(result.error);
    const video: MyVideo = { jobId: result.value, prompt, seconds, createdAt: new Date().toISOString(), status: "making" };
    saveMyVideo(video);
    onOpen(video);
  };

  const openId = open?.jobId;
  useEffect(() => {
    if (openId) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [openId]);

  if (!open) return <PromptStep starting={starting} error={error} onMake={make} />;
  return <MakingPanel key={open.jobId} video={open} onAgain={() => make(open.prompt, open.seconds)} onAnother={onAnother} />;
}
