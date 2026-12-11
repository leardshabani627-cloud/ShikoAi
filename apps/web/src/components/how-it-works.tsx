"use client";
import { useMessages } from "@/lib/ui-language";
import { SectionTitle } from "./section-title";

/** Three numbered steps from the idea to the posted video. */
export function HowItWorks() {
  const t = useMessages();
  const how = t.landing.how;
  return (
    <section aria-labelledby="how" className="mx-auto w-full max-w-6xl py-20 sm:py-28">
      <SectionTitle id="how">{how.title}</SectionTitle>
      <ol className="mt-12 grid gap-4 sm:grid-cols-3 sm:gap-5">
        {how.steps.map((step, index) => (
          <li key={step.title} className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-panel/70 p-6 sm:p-7">
            <span aria-hidden className="pointer-events-none absolute -right-3 -top-6 text-[7rem] font-black leading-none text-white/[0.04]">
              {index + 1}
            </span>
            <span className="grid size-10 place-items-center rounded-xl bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] text-sm font-bold text-white shadow-[0_8px_24px_-8px_rgb(139_124_246/0.9)]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-5 text-lg font-semibold tracking-tight">{step.title}</h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
