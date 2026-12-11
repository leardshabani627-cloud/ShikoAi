"use client";
import { useEffect } from "react";
import type { UiLanguage } from "@/lib/messages";
import { setUiLanguage, useMessages, useUiLanguage } from "@/lib/ui-language";
import { useScrolled } from "@/lib/use-scrolled";

const LANGUAGES: readonly { value: UiLanguage; label: string }[] = [
  { value: "sq", label: "SQ" },
  { value: "en", label: "EN" },
];

/** The play mark in the blue-violet square, as in the app icon. */
export function ShikoLogo({ withName = false }: { withName?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] text-white shadow-[0_6px_22px_-6px_rgb(139_124_246/0.75)] ring-1 ring-white/20">
        <svg viewBox="0 0 16 16" className="ml-0.5 size-3.5 fill-current">
          <path d="M4 2.5v11l9-5.5z" />
        </svg>
      </span>
      {withName ? (
        <span>
          Shiko<span className="bg-[linear-gradient(135deg,#7aa7f5,#a78bfa)] bg-clip-text text-transparent">Ai</span>
        </span>
      ) : (
        <span className="sr-only">ShikoAi</span>
      )}
    </span>
  );
}

/**
 * The bar on top: the logo on small screens (the rail has it on wide ones), the language switch and, on the
 * front page, "Make a video". Clear over the hero, a dark blurred bar once the page scrolls.
 */
export function AppHeader({ onMake }: { onMake?: () => void }) {
  const scrolled = useScrolled();
  return (
    <header
      className={`sticky top-0 z-30 -mx-4 flex h-20 items-center justify-between gap-3 px-4 transition-colors duration-300 sm:-mx-8 sm:px-8 lg:h-[5.5rem] ${
        scrolled ? "border-b border-white/[0.06] bg-night/80 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <span className="lg:invisible">
        <ShikoLogo withName />
      </span>
      <div className="flex items-center gap-2 sm:gap-3">
        <LanguageSwitch />
        {onMake && <MakeVideoButton onMake={onMake} />}
      </div>
    </header>
  );
}

/** Jumps to the prompt bar and puts the cursor in it; just a plus on phones. */
function MakeVideoButton({ onMake }: { onMake: () => void }) {
  const t = useMessages();
  return (
    <button
      type="button"
      onClick={onMake}
      aria-label={t.landing.hero.makeVideo}
      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] px-3 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgb(139_124_246/0.9)] transition hover:brightness-110 active:scale-[0.98] sm:px-4"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth={2.2} strokeLinecap="round">
        <path d="M10 4.5v11M4.5 10h11" />
      </svg>
      <span className="hidden sm:inline">{t.landing.hero.makeVideo}</span>
    </button>
  );
}

/** SQ / EN. Also keeps <html lang> in step, so screen readers and hyphenation use the right language. */
export function LanguageSwitch() {
  const language = useUiLanguage();
  const t = useMessages();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <div role="group" aria-label={t.switchLanguage} className="flex items-center gap-0.5 rounded-xl bg-white/[0.04] p-1 text-sm font-semibold ring-1 ring-white/10 backdrop-blur">
      <svg aria-hidden viewBox="0 0 20 20" className="mx-1.5 hidden size-4 fill-none stroke-muted sm:block" strokeWidth={1.6}>
        <circle cx="10" cy="10" r="7.25" />
        <path d="M2.75 10h14.5M10 2.75c2 2.1 2.9 4.5 2.9 7.25S12 15.15 10 17.25C8 15.15 7.1 12.75 7.1 10S8 4.85 10 2.75Z" />
      </svg>
      {LANGUAGES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={language === value}
          onClick={() => setUiLanguage(value)}
          className={`rounded-lg px-2.5 py-1 transition ${language === value ? "bg-white/10 text-ink" : "text-muted hover:text-ink"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
