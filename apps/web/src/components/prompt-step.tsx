"use client";
import { VIDEO_SECONDS } from "@shikoai/core";
import { useRef, useState } from "react";
import type { ApiError } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { ErrorNote } from "./error-note";
import { IdeaCards } from "./idea-cards";
import { LengthPicker } from "./length-picker";
import { PromptBox } from "./prompt-box";
import { Showcase } from "./showcase";
import { Welcome } from "./welcome";

const MIN_LETTERS = 3;

interface PromptStepProps {
  starting: boolean;
  error?: ApiError;
  onMake: (prompt: string, seconds: number) => void;
}

/** The welcome screen: the greeting and three ideas in the middle, the length and the prompt box at the bottom. */
export function PromptStep({ starting, error, onMake }: PromptStepProps) {
  const t = useMessages();
  const box = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState("");
  const [seconds, setSeconds] = useState<number>(VIDEO_SECONDS.max);
  const [tooShort, setTooShort] = useState(false);

  const make = () => {
    if (starting) return;
    if (prompt.trim().length < MIN_LETTERS) return setTooShort(true);
    setTooShort(false);
    onMake(prompt.trim(), seconds);
  };

  const pick = (idea: string) => {
    setPrompt(idea);
    setTooShort(false);
    box.current?.focus({ preventScroll: true });
  };
  const fromShowcase = (idea: string) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    pick(idea);
  };

  return (
    <>
      <div className="flex min-h-[calc(100dvh-5.5rem)] w-full max-w-[34rem] flex-col lg:min-h-[calc(100dvh-9rem)]">
        <div className="flex flex-1 flex-col items-center justify-center gap-7 py-6 sm:gap-9 sm:py-8">
          <Welcome />
          <IdeaCards onPick={pick} />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex justify-end">
            <LengthPicker seconds={seconds} onChange={setSeconds} />
          </div>
          <PromptBox ref={box} prompt={prompt} invalid={tooShort} busy={starting} onChange={setPrompt} onSubmit={make} />
          {tooShort && (
            <p role="alert" className="px-2 text-sm font-medium text-danger">
              {t.prompt.tooShort}
            </p>
          )}
          {error && <ErrorNote error={error} />}
          <SeeShowcase />
        </div>
      </div>
      <Showcase onUse={fromShowcase} />
    </>
  );
}

/** A quiet link under the box down to the videos made with ShikoAi. */
function SeeShowcase() {
  const t = useMessages();
  return (
    <a
      href="#showcase"
      className="group mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted transition hover:text-ink"
    >
      {t.showcase.see}
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="size-4 fill-none stroke-current transition group-hover:translate-y-0.5"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5" />
      </svg>
    </a>
  );
}
