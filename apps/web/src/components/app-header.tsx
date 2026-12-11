"use client";
import { useEffect } from "react";
import type { UiLanguage } from "@/lib/messages";
import { setUiLanguage, useMessages, useUiLanguage } from "@/lib/ui-language";

const LANGUAGES: readonly { value: UiLanguage; label: string }[] = [
  { value: "sq", label: "SQ" },
  { value: "en", label: "EN" },
];

/** The play mark in a coral square, as in the app icon. */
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

/** The logo on small screens (the rail has it on wide ones) and the language switch, top right. */
export function AppHeader() {
  const language = useUiLanguage();
  const t = useMessages();

  // Keep <html lang> in step, so screen readers and hyphenation use the right language.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <header className="flex items-center justify-between py-5 lg:justify-end lg:py-6">
      <span className="lg:hidden">
        <ShikoLogo withName />
      </span>
      <div role="group" aria-label={t.switchLanguage} className="flex items-center gap-1 rounded-xl bg-white p-1 text-sm font-semibold text-night shadow-lg">
        <svg aria-hidden viewBox="0 0 20 20" className="mx-1.5 size-4 fill-none stroke-[#3b82f6]" strokeWidth={1.6}>
          <circle cx="10" cy="10" r="7.25" />
          <path d="M2.75 10h14.5M10 2.75c2 2.1 2.9 4.5 2.9 7.25S12 15.15 10 17.25C8 15.15 7.1 12.75 7.1 10S8 4.85 10 2.75Z" />
        </svg>
        {LANGUAGES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={language === value}
            onClick={() => setUiLanguage(value)}
            className={`rounded-lg px-2.5 py-1 transition ${language === value ? "bg-night text-white" : "text-night/60 hover:text-night"}`}
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  );
}
