"use client";
import type { JobView } from "@/lib/job-view";
import { progressPercent } from "@/lib/progress";
import { useMessages } from "@/lib/ui-language";
import { useNow } from "@/lib/use-video-job";
import { Spinner } from "./ui";

const STEPS = ["queued", "writing", "rendering", "done"] as const;
type Step = (typeof STEPS)[number];

function currentStep(job: JobView | undefined): Step {
  if (!job || job.status === "queued" || job.status === "scraping") return "queued";
  if (job.status === "failed") return "rendering";
  return job.status;
}

/** Step 5 while it runs: a progress bar and the steps, ticked off as the server reports them. */
export function MakeProgress({ job }: { job: JobView | undefined }) {
  const t = useMessages();
  const now = useNow(job?.status !== "done");
  const percent = job ? progressPercent(job, now) : 2;
  const activeIndex = STEPS.indexOf(currentStep(job));

  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{t.progress.title}</h2>
          <span className="text-sm font-semibold tabular-nums text-muted">{Math.round(percent)}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">{t.progress.hint}</p>
      </div>

      <ol className="flex flex-col gap-3">
        {STEPS.map((step, index) => (
          <StepRow key={step} label={t.progress.steps[step]} state={index < activeIndex || job?.status === "done" ? "done" : index === activeIndex ? "active" : "next"} />
        ))}
      </ol>
    </div>
  );
}

function StepRow({ label, state }: { label: string; state: "done" | "active" | "next" }) {
  return (
    <li className={`flex items-center gap-3 text-sm ${state === "next" ? "text-muted" : "font-medium"}`}>
      <span
        aria-hidden
        className={`grid size-6 place-items-center rounded-full text-xs ${
          state === "done" ? "bg-ok text-white" : state === "active" ? "bg-accent-soft text-accent" : "border border-line"
        }`}
      >
        {state === "done" ? "✓" : state === "active" ? <Spinner className="size-3" /> : null}
      </span>
      {label}
    </li>
  );
}
