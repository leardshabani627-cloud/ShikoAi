"use client";
import { VIDEO_SECONDS } from "@shikoai/core";
import { useRef, useState } from "react";
import type { ApiError } from "@/lib/job-view";
import { FeatureRows } from "./feature-rows";
import { FrontFaq } from "./front-faq";
import { FrontHero } from "./front-hero";
import { HowItWorks } from "./how-it-works";
import { Showcase } from "./showcase";

const MIN_LETTERS = 3;

interface PromptStepProps {
  starting: boolean;
  error?: ApiError;
  onMake: (prompt: string, seconds: number) => void;
}

/** The front page: the hero with the prompt bar, then what ShikoAi does and the videos it made. */
export function PromptStep({ starting, error, onMake }: PromptStepProps) {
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
    <div className="flex flex-col self-stretch">
      <FrontHero
        box={box}
        prompt={prompt}
        seconds={seconds}
        tooShort={tooShort}
        starting={starting}
        error={error}
        onPrompt={setPrompt}
        onSeconds={setSeconds}
        onMake={make}
        onPick={pick}
      />
      <HowItWorks />
      <FeatureRows />
      <Showcase onUse={fromShowcase} />
      <FrontFaq />
    </div>
  );
}
