"use client";
import { useMessages } from "@/lib/ui-language";

/** The three starting ideas as small chips under the prompt bar; a tap puts the idea's prompt in the box. */
export function IdeaChips({ onPick }: { onPick: (prompt: string) => void }) {
  const t = useMessages();
  return (
    <ul aria-label={t.prompt.ideas} className="flex flex-wrap justify-center gap-2">
      {t.prompt.cards.map((card, index) => (
        <li key={card.prompt}>
          <button
            type="button"
            onClick={() => onPick(card.prompt)}
            title={card.prompt}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-sm font-medium text-ink/90 backdrop-blur transition hover:border-white/30 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden className="size-1.5 rounded-full bg-[linear-gradient(135deg,#5b8def,#8b7cf6)]" />
            {t.landing.hero.chips[index]}
          </button>
        </li>
      ))}
    </ul>
  );
}
