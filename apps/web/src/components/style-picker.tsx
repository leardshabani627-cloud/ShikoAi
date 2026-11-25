"use client";
import { STYLE_IDS, type StyleId } from "@shikoai/core";
import { useMessages } from "@/lib/ui-language";
import type { StyleChoice } from "@/lib/use-make-video-flow";

/** Three style cards with a looping preview each, plus "AI picks" (the default). */
export function StylePicker({ value, onChange }: { value: StyleChoice; onChange: (value: StyleChoice) => void }) {
  const t = useMessages();

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        aria-pressed={value === "ai"}
        onClick={() => onChange("ai")}
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
          value === "ai" ? "border-accent bg-accent-soft" : "border-line bg-white hover:border-ink/40"
        }`}
      >
        <span aria-hidden className="text-xl">✨</span>
        <span>
          <span className="block font-semibold">{t.style.ai}</span>
          <span className="block text-xs text-muted">{t.style.aiHint}</span>
        </span>
      </button>

      <div role="radiogroup" aria-label={t.style.title} className="grid grid-cols-3 gap-2.5">
        {STYLE_IDS.map((styleId) => (
          <StyleCard key={styleId} styleId={styleId} selected={value === styleId} onSelect={() => onChange(styleId)} />
        ))}
      </div>
    </div>
  );
}

function StyleCard({ styleId, selected, onSelect }: { styleId: StyleId; selected: boolean; onSelect: () => void }) {
  const t = useMessages();

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${t.style.names[styleId]}: ${t.style.blurbs[styleId]}`}
      onClick={onSelect}
      className="group flex flex-col gap-1.5 text-left"
    >
      <span
        className={`relative block aspect-[9/16] overflow-hidden rounded-2xl border-2 bg-ink transition ${
          selected ? "border-accent shadow-[0_0_0_3px_rgba(255,90,54,0.18)]" : "border-transparent"
        }`}
      >
        <video
          src={`/styles/${styleId}.mp4`}
          poster={`/styles/${styleId}.jpg`}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          className="size-full object-cover"
        />
        {selected && (
          <span aria-hidden className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-white">
            ✓
          </span>
        )}
      </span>
      <span className="text-sm font-semibold">{t.style.names[styleId]}</span>
      <span className="text-xs leading-snug text-muted">{t.style.blurbs[styleId]}</span>
    </button>
  );
}
