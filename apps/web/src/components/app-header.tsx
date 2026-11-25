"use client";
import { useEffect } from "react";
import type { UiLanguage } from "@/lib/messages";
import { setUiLanguage, useMessages, useUiLanguage } from "@/lib/ui-language";

const LANGUAGES: readonly { value: UiLanguage; label: string }[] = [
  { value: "sq", label: "SQ" },
  { value: "en", label: "EN" },
];

export function AppHeader() {
  const language = useUiLanguage();
  const t = useMessages();

  // Keep <html lang> in step, so screen readers and hyphenation use the right language.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <header className="flex items-center justify-between py-4">
      <span className="flex items-center gap-2 text-xl font-bold tracking-tight">
        <span aria-hidden className="grid size-8 place-items-center rounded-xl bg-accent text-white">
          <svg viewBox="0 0 16 16" className="ml-0.5 size-3.5 fill-current">
            <path d="M4 2.5v11l9-5.5z" />
          </svg>
        </span>
        <span>
          Shiko<span className="text-accent">Ai</span>
        </span>
      </span>
      <div role="group" aria-label={t.switchLanguage} className="flex rounded-full border border-line bg-white p-0.5 text-sm font-semibold">
        {LANGUAGES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={language === value}
            onClick={() => setUiLanguage(value)}
            className={`rounded-full px-3 py-1 transition ${language === value ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  );
}
