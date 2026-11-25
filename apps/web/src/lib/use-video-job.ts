"use client";
import { useEffect, useState } from "react";
import { fetchJob } from "./api-client";
import type { ApiError, JobView } from "./job-view";

const POLL_MS = 1500;
/** A dropped connection is retried this many times before the page says so. */
const NETWORK_TRIES = 5;

export interface FollowedJob {
  view?: JobView;
  error?: ApiError;
}

/** Follows a video job until it is done or failed, asking the server every 1.5 s. */
export function useVideoJob(jobId: string | undefined): FollowedJob {
  const [followed, setFollowed] = useState<FollowedJob & { jobId?: string }>({});

  useEffect(() => {
    if (!jobId) return;
    let stopped = false;
    let timer: number | undefined;
    let networkFailures = 0;

    const poll = async () => {
      const result = await fetchJob(jobId);
      if (stopped) return;
      if (result.ok) {
        networkFailures = 0;
        setFollowed({ jobId, view: result.value });
        if (result.value.status === "done" || result.value.status === "failed") return;
      } else if (result.error.code !== "NETWORK" || ++networkFailures >= NETWORK_TRIES) {
        setFollowed((current) => ({ ...current, jobId, error: result.error }));
        return;
      }
      timer = window.setTimeout(poll, POLL_MS);
    };
    void poll();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [jobId]);

  return followed.jobId === jobId ? followed : {};
}

/** The current time, ticking while `active`, for progress that moves between polls. */
export function useNow(active: boolean, everyMs = 500): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [active, everyMs]);

  return now;
}
