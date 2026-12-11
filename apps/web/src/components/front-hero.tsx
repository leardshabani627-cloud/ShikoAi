"use client";
import type { Ref } from "react";
import type { ApiError } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { ErrorNote } from "./error-note";
import { HeroReel } from "./hero-reel";
import { IdeaChips } from "./idea-chips";
import { PromptBar } from "./prompt-bar";

interface FrontHeroProps {
  box: Ref<HTMLTextAreaElement>;
  prompt: string;
  seconds: number;
  tooShort: boolean;
  starting: boolean;
  error?: ApiError;
  onPrompt: (prompt: string) => void;
  onSeconds: (seconds: number) => void;
  onMake: () => void;
  onPick: (prompt: string) => void;
}

/** The first screen: real ShikoAi videos behind a big headline, and the prompt bar right there. */
export function FrontHero({ box, prompt, seconds, tooShort, starting, error, onPrompt, onSeconds, onMake, onPick }: FrontHeroProps) {
  const t = useMessages();
  const hero = t.landing.hero;
  return (
    <section className="relative isolate -mx-4 -mt-20 flex min-h-[92dvh] flex-col items-center justify-center px-4 pb-16 pt-32 sm:-mx-8 sm:px-8 lg:-mt-[5.5rem] lg:pt-36">
      <HeroReel />
      <div className="flex w-full max-w-6xl flex-col items-center gap-6 text-center sm:gap-7">
        <span className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink/85 backdrop-blur">
          {hero.label}
        </span>
        <h1 className="bg-[linear-gradient(180deg,#ffffff_30%,#c3cae0)] bg-clip-text pt-1 text-[clamp(2.1rem,6.6vw,4.6rem)] font-black uppercase leading-[1.04] tracking-[-0.035em] text-transparent [text-wrap:balance]">
          <span className="block">{hero.title[0]}</span>
          <span className="block">{hero.title[1]}</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-ink/80 sm:text-lg">{hero.sub}</p>
        <div className="flex w-full max-w-2xl flex-col gap-3">
          <PromptBar ref={box} prompt={prompt} seconds={seconds} invalid={tooShort} busy={starting} onPrompt={onPrompt} onSeconds={onSeconds} onSubmit={onMake} />
          {tooShort && (
            <p role="alert" className="px-2 text-left text-sm font-medium text-danger">
              {t.prompt.tooShort}
            </p>
          )}
          {error && <ErrorNote error={error} />}
        </div>
        <IdeaChips onPick={onPick} />
      </div>
    </section>
  );
}
