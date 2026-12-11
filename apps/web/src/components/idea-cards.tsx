"use client";
import Image from "next/image";
import type { IdeaCard } from "@/lib/messages";
import { useMessages } from "@/lib/ui-language";

/** Each card's colours and the two stills from ShikoAi's own 3D kit that peek out of it. */
const CARD_LOOKS = [
  { background: "bg-[linear-gradient(135deg,#8b7cf6_0%,#6d7cf0_55%,#5a9cf0_100%)]", front: "/cards/kosovo-flag.jpg", back: "/cards/albania-flag.jpg" },
  { background: "bg-[linear-gradient(135deg,#69b7ec_0%,#9cc9e8_50%,#f2c9a5_100%)]", front: "/cards/roman-temple.jpg", back: "/cards/roman-statue.jpg" },
  { background: "bg-[linear-gradient(120deg,#f08bb8_0%,#f4a98a_45%,#f2d27e_75%,#9fdcc0_100%)]", front: "/cards/mars-rocket.jpg", back: "/cards/globe.jpg" },
] as const;

/** Three ideas to start from; a tap puts the idea's prompt in the box. */
export function IdeaCards({ onPick }: { onPick: (prompt: string) => void }) {
  const t = useMessages();
  return (
    <ul aria-label={t.prompt.ideas} className="grid w-full grid-cols-1 gap-3 min-[480px]:grid-cols-3">
      {t.prompt.cards.map((card, index) => (
        <li key={card.prompt}>
          <IdeaCardButton card={card} look={CARD_LOOKS[index] ?? CARD_LOOKS[0]} onPick={onPick} />
        </li>
      ))}
    </ul>
  );
}

function IdeaCardButton({ card, look, onPick }: { card: IdeaCard; look: (typeof CARD_LOOKS)[number]; onPick: (prompt: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(card.prompt)}
      className={`group relative flex h-[4.5rem] w-full flex-col justify-start min-[480px]:h-32 overflow-hidden rounded-2xl p-3.5 text-left shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)] ring-1 ring-white/15 transition duration-200 hover:-translate-y-0.5 hover:ring-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${look.background}`}
    >
      <span className="relative z-10 block max-w-[78%] text-[0.85rem] sm:text-[0.9rem] font-semibold leading-snug text-white [text-shadow:0_1px_6px_rgb(0_0_0/0.25)]">
        {card.title}
      </span>
      <Image
        width={300}
        height={400}
        sizes="64px"
        src={look.back}
        alt=""
        className="absolute -bottom-9 right-12 w-12 min-[480px]:w-14 rotate-[-10deg] rounded-lg border border-white/50 shadow-lg transition duration-300 group-hover:rotate-[-14deg]"
      />
      <Image
        width={300}
        height={400}
        sizes="64px"
        src={look.front}
        alt=""
        className="absolute -bottom-10 right-2 w-14 min-[480px]:-bottom-7 min-[480px]:w-16 rotate-[8deg] rounded-lg border border-white/60 shadow-xl transition duration-300 group-hover:-translate-y-1 group-hover:rotate-[4deg]"
      />
    </button>
  );
}
