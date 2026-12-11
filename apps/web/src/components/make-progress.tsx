"use client";
import type { JobView, StepState } from "@/lib/job-view";
import { progressPercent } from "@/lib/progress";
import { useMessages } from "@/lib/ui-language";
import { useNow } from "@/lib/use-video-job";
import { Spinner } from "./ui";

/** While the video is made: the prompt, a progress bar, and the six steps ticked off as the server reports them. */
export function MakeProgress({ job, prompt }: { job: JobView | undefined; prompt: string }) {
  const t = useMessages();
  const now = useNow(job?.status !== "done");
  const percent = job ? progressPercent(job, now) : 2;
  const queued = job?.status === "queued" && job.queuePlace !== undefined;

  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      <p className="rounded-2xl bg-raise px-4 py-3 text-sm leading-relaxed text-ink/80">“{job?.prompt ?? prompt}”</p>
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{job?.title ?? t.progress.title}</h2>
          <span className="text-sm font-semibold tabular-nums text-muted">{Math.round(percent)}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10"
        >
          <div className="h-full rounded-full bg-[linear-gradient(90deg,#5b8def,#8b7cf6,#c4b5fd)] transition-[width] duration-500 ease-out" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">{queued ? t.progress.queued(job.queuePlace ?? 0) : t.progress.hint}</p>
      </div>

      <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {(job?.steps ?? []).map((step) => (
          <StepChip key={step.id} label={t.progress.steps[step.id]} state={step.state} />
        ))}
      </ol>
      {job?.hook && <p className="text-center text-base font-semibold leading-snug">“{job.hook}”</p>}
    </div>
  );
}

function StepChip({ label, state }: { label: string; state: StepState }) {
  const look = state === "done" ? "bg-ok/15 text-ok" : state === "doing" ? "bg-accent/15 text-accent" : "bg-raise text-muted";
  return (
    <li className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold ${look}`}>
      {state === "done" && <span aria-hidden>✓</span>}
      {state === "doing" && <Spinner className="size-3" />}
      {label}
    </li>
  );
}
