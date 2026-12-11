"use client";
import type { Ref } from "react";
import { useMessages } from "@/lib/ui-language";
import { LengthPicker } from "./length-picker";
import { PromptBox } from "./prompt-box";

interface PromptBarProps {
  ref: Ref<HTMLTextAreaElement>;
  prompt: string;
  seconds: number;
  invalid: boolean;
  busy: boolean;
  onPrompt: (prompt: string) => void;
  onSeconds: (seconds: number) => void;
  onSubmit: () => void;
}

/** The hero's prompt bar: one glass panel with the box, the length, what every video gets, and send. */
export function PromptBar({ ref, prompt, seconds, invalid, busy, onPrompt, onSeconds, onSubmit }: PromptBarProps) {
  const t = useMessages();
  const tools = (
    <>
      <LengthPicker seconds={seconds} onChange={onSeconds} align="left" />
      {t.landing.hero.fixed.map((fact) => (
        <span key={fact} className="hidden h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-muted sm:inline-flex">
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-none stroke-accent" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
          {fact}
        </span>
      ))}
    </>
  );
  return <PromptBox ref={ref} prompt={prompt} invalid={invalid} busy={busy} onChange={onPrompt} onSubmit={onSubmit} tools={tools} />;
}
