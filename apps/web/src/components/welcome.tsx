"use client";
import { useMessages } from "@/lib/ui-language";

/** The glowing star, the greeting and the big question. */
export function Welcome() {
  const t = useMessages();
  return (
    <div className="flex flex-col items-center text-center">
      <svg aria-hidden viewBox="0 0 64 64" className="star-glow size-16 sm:size-[4.5rem]">
        <defs>
          <linearGradient id="star-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e0f2fe" />
            <stop offset="0.55" stopColor="#7dd3fc" />
            <stop offset="1" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <path d="M27 14c1.6 9.6 5.4 13.4 15 15-9.6 1.6-13.4 5.4-15 15-1.6-9.6-5.4-13.4-15-15 9.6-1.6 13.4-5.4 15-15Z" fill="url(#star-fill)" />
        <path d="M46 6c.8 4.8 2.7 6.7 7.5 7.5-4.8.8-6.7 2.7-7.5 7.5-.8-4.8-2.7-6.7-7.5-7.5 4.8-.8 6.7-2.7 7.5-7.5Z" fill="#e0f2fe" />
      </svg>
      <p className="mt-6 text-sm font-medium text-muted sm:text-base">{t.welcome}</p>
      <h1 className="mt-2 bg-[linear-gradient(180deg,#ffffff_20%,#9aa0b4)] bg-clip-text pb-1 text-4xl font-semibold tracking-[-0.03em] text-transparent sm:text-5xl">
        {t.ask}
      </h1>
    </div>
  );
}
