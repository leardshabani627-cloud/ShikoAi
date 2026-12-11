"use client";
import { useMessages } from "@/lib/ui-language";
import { SectionTitle } from "./section-title";

/** Short answers about what is true today: free, no account, length, time, languages, facts. */
export function FrontFaq() {
  const t = useMessages();
  const faq = t.landing.faq;
  return (
    <section aria-labelledby="faq" className="mx-auto w-full max-w-3xl py-20 sm:py-28">
      <SectionTitle id="faq">{faq.title}</SectionTitle>
      <div className="mt-12 flex flex-col gap-3">
        {faq.items.map((item) => (
          <details key={item.q} className="group rounded-2xl border border-white/[0.07] bg-panel/70 open:bg-panel">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
              {item.q}
              <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0 fill-none stroke-muted transition group-open:rotate-45" strokeWidth={1.8} strokeLinecap="round">
                <path d="M10 4.5v11M4.5 10h11" />
              </svg>
            </summary>
            <p className="px-5 pb-5 leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
