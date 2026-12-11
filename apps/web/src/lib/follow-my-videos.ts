"use client";
import { useEffect } from "react";
import { fetchJob } from "./api-client";
import type { MyVideo } from "./my-videos";
import { updateMyVideo } from "./my-videos-store";

const EVERY_MS = 6000;

/** Keeps the rail's videos that are still being made up to date (title, done or failed), except the open one. */
export function useFollowMyVideos(videos: readonly MyVideo[], openJobId: string | undefined): void {
  const making = videos.filter((video) => video.status === "making" && video.jobId !== openJobId).map((video) => video.jobId);
  const key = making.join(",");

  useEffect(() => {
    if (!key) return;
    const check = async () => {
      for (const jobId of key.split(",")) {
        const result = await fetchJob(jobId);
        if (!result.ok) {
          if (result.error.code === "JOB_NOT_FOUND") updateMyVideo(jobId, { status: "failed" });
          continue;
        }
        const { status, title } = result.value;
        updateMyVideo(jobId, { status: status === "done" || status === "failed" ? status : "making", ...(title ? { title } : {}) });
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), EVERY_MS);
    return () => window.clearInterval(timer);
  }, [key]);
}
