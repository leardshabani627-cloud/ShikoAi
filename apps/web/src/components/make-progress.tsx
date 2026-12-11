"use client";
import type { JobView } from "@/lib/job-view";
import { progressPercent, secondsLeft } from "@/lib/progress";
import { useMessages } from "@/lib/ui-language";
import { useNow } from "@/lib/use-video-job";
import { SceneStills, StepList } from "./progress-parts";

/**
 * While the video is made: its title and prompt, the time left, each step as a sentence, and the scene
 * stills as soon as the shot check has them. The page can be left: the video keeps going.
 */
export function MakeProgress({ job, prompt }: { job: JobView | undefined; prompt: string }) {
  const t = useMessages();
  const now = useNow(job?.status !== "done");
  const percent = job ? progressPercent(job, now) : 2;
  const queued = job?.status === "queued";
  const status = queued ? t.progress.queued(job.queuePlace ?? 0) : job ? t.progress.left(secondsLeft(job, now)) : t.progress.queued(0);

  return (
    <div className="flex flex-col gap-6" aria-live="polite">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{t.progress.title}</p>
        <h2 className="text-xl font-semibold leading-snug tracking-tight text-balance">{job?.title ?? `“${prompt}”`}</h2>
        {job?.title && <p className="text-sm leading-relaxed text-muted">“{prompt}”</p>}
      </header>

      <div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          aria-valuetext={status}
          className="h-2 overflow-hidden rounded-full bg-white/10"
        >
          <div className="progress-fill h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-2.5 flex items-baseline justify-between text-sm">
          <span className="font-medium text-ink/90">{status}</span>
          <span className="font-semibold tabular-nums text-muted">{Math.round(percent)}%</span>
        </div>
      </div>

      <StepList steps={job?.steps ?? []} place={job?.place} />
      {job?.stills && <SceneStills urls={job.stills} />}
      {job?.hook && <p className="border-l-2 border-accent/60 pl-4 text-base font-semibold leading-snug text-ink/90">“{job.hook}”</p>}
      <p className="rounded-2xl bg-raise/70 px-4 py-3 text-sm leading-relaxed text-muted">{t.progress.hint}</p>
    </div>
  );
}
