"use client";
import { PROMPT_LETTERS } from "@shikoai/core";
import type { ReactNode, Ref } from "react";
import { useMessages, useUiLanguage } from "@/lib/ui-language";
import { useSpeechInput } from "@/lib/use-speech-input";
import { MicButton } from "./mic-button";
import { Spinner } from "./ui";

const MAX_LETTERS = PROMPT_LETTERS.max;
/** From here on the box shows how many letters are left to use. */
const NEAR_LIMIT = MAX_LETTERS - 500;

interface PromptBoxProps {
  ref: Ref<HTMLTextAreaElement>;
  prompt: string;
  invalid: boolean;
  busy: boolean;
  onChange: (prompt: string) => void;
  onSubmit: () => void;
  /** Chips in the bottom row (length, what every video gets); without them the row always shows the letter count. */
  tools?: ReactNode;
}

/** The prompt box, a glass panel: Enter sends, Shift+Enter starts a new line; the round button sends too. The mic speaks into it. */
export function PromptBox({ ref, prompt, invalid, busy, onChange, onSubmit, tools }: PromptBoxProps) {
  const t = useMessages();
  const ready = prompt.trim().length > 0;
  const speech = useSpeechInput({ language: useUiLanguage(), text: prompt, max: MAX_LETTERS, onText: onChange });
  const send = () => {
    speech.stop();
    onSubmit();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className={`w-full rounded-3xl border bg-night/60 px-4 pb-3 pt-4 text-left shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl transition focus-within:border-white/25 sm:px-5 ${
        invalid ? "border-danger/70" : "border-white/15"
      }`}
    >
      <PromptText
        ref={ref}
        prompt={prompt}
        invalid={invalid}
        onType={(text) => {
          if (speech.listening) speech.stop();
          onChange(text);
        }}
        onEnter={send}
      />
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {tools}
          {(!tools || prompt.length >= NEAR_LIMIT) && <LetterCount letters={prompt.length} />}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {speech.supported && <MicButton listening={speech.listening} label={speech.listening ? t.prompt.stopSpeaking : t.prompt.speak} onPress={speech.listening ? speech.stop : speech.start} />}
          <SendButton ready={ready} busy={busy} label={t.prompt.button} />
        </div>
      </div>
      {speech.blocked && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t.prompt.micBlocked}
        </p>
      )}
    </form>
  );
}

interface PromptTextProps {
  ref: Ref<HTMLTextAreaElement>;
  prompt: string;
  invalid: boolean;
  onType: (text: string) => void;
  onEnter: () => void;
}

/** The text area with its hidden label: Enter calls onEnter, Shift+Enter (or an open IME) types a new line. */
function PromptText({ ref, prompt, invalid, onType, onEnter }: PromptTextProps) {
  const t = useMessages();
  return (
    <>
      <label htmlFor="prompt" className="sr-only">
        {t.prompt.title}
      </label>
      <textarea
        id="prompt"
        ref={ref}
        value={prompt}
        maxLength={MAX_LETTERS}
        rows={2}
        placeholder={t.prompt.placeholder}
        aria-invalid={invalid}
        onChange={(event) => onType(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          onEnter();
        }}
        className="block max-h-[40dvh] min-h-[3.5rem] w-full resize-none overflow-y-auto bg-transparent text-base field-sizing-content leading-relaxed text-ink outline-none placeholder:text-muted/80 sm:text-lg"
      />
    </>
  );
}

/** The round send button: dim while the box is empty, white when there is something to send. */
function SendButton({ ready, busy, label }: { ready: boolean; busy: boolean; label: string }) {
  return (
    <button
      type="submit"
      aria-label={label}
      title={label}
      aria-busy={busy}
      disabled={busy}
      className={`grid size-9 place-items-center rounded-full transition active:scale-95 disabled:cursor-wait ${
        ready || busy ? "bg-white text-night hover:bg-white/90" : "bg-white/10 text-white/45 hover:bg-white/15"
      }`}
    >
      {busy ? (
        <Spinner />
      ) : (
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 15.5v-11M5 9.5l5-5 5 5" />
        </svg>
      )}
    </button>
  );
}

/** "2640/3000": the letters used, red at the limit. */
function LetterCount({ letters }: { letters: number }) {
  return <span className={`text-xs tabular-nums ${letters >= MAX_LETTERS ? "text-danger" : "text-muted/70"}`}>{letters}/{MAX_LETTERS}</span>;
}
