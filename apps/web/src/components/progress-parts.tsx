"use client";
import Image from "next/image";
import type { StepState, VisibleStep } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { Spinner } from "./ui";

/** The six steps as sentences: done ones ticked, the running one lit with what it is building. */
export function StepList({ steps, place }: { steps: { id: VisibleStep; state: StepState }[]; place?: string }) {
  const t = useMessages();
  return (
    <ol className="flex flex-col gap-1">
      {steps.map((step) => (
        <li key={step.id} className={`flex items-start gap-3 rounded-xl px-2 py-1.5 ${step.state === "doing" ? "bg-accent/10" : ""}`}>
          <StepMark state={step.state} />
          <span className="flex min-w-0 flex-col">
            <span className={`text-sm ${step.state === "doing" ? "font-semibold text-ink" : step.state === "done" ? "text-ink/70" : "text-muted/70"}`}>
              {t.progress.steps[step.id]}
            </span>
            {step.state === "doing" && step.id === "scenes" && place && <span className="truncate text-xs text-muted">{t.progress.building(place)}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function StepMark({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok/15 text-ok">
        <svg viewBox="0 0 16 16" className="size-3 fill-none stroke-current" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
    );
  }
  if (state === "doing") {
    return (
      <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/20 text-accent">
        <Spinner className="size-3" />
      </span>
    );
  }
  return <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center"><span className="size-1.5 rounded-full bg-white/20" /></span>;
}

/** The scenes so far, one still per shot, appearing as the shot check takes them. */
export function SceneStills({ urls }: { urls: string[] }) {
  const t = useMessages();
  return (
    <figure className="flex flex-col gap-2.5">
      <figcaption className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{t.progress.stills}</figcaption>
      <div className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
        {urls.map((url, index) => (
          <div
            key={url}
            className="still-in relative aspect-[9/16] w-[4.5rem] shrink-0 snap-start overflow-hidden rounded-xl bg-raise ring-1 ring-white/10"
            style={{ animationDelay: `${index * 70}ms` }}
          >
            <Image src={url} alt="" fill sizes="72px" className="object-cover" />
          </div>
        ))}
      </div>
    </figure>
  );
}
