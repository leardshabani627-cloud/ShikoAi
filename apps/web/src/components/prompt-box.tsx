"use client";
import type { Ref } from "react";
import { useMessages } from "@/lib/ui-language";
import { Spinner } from "./ui";

const MAX_LETTERS = 500;

interface PromptBoxProps {
  ref: Ref<HTMLTextAreaElement>;
  prompt: string;
  invalid: boolean;
  busy: boolean;
  onChange: (prompt: string) => void;
  onSubmit: () => void;
}

/** The prompt box: Enter sends, Shift+Enter starts a new line; the round button sends too. */
export function PromptBox({ ref, prompt, invalid, busy, onChange, onSubmit }: PromptBoxProps) {
  const t = useMessages();
  const ready = prompt.trim().length > 0;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className={`rounded-2xl border bg-panel/90 px-4 pb-3 pt-3.5 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)] backdrop-blur transition focus-within:border-white/20 ${
        invalid ? "border-danger/70" : "border-line"
      }`}
    >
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
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          onSubmit();
        }}
        className="block w-full resize-none bg-transparent text-base leading-relaxed text-ink outline-none placeholder:text-muted/80"
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs tabular-nums text-muted/70">
          {prompt.length}/{MAX_LETTERS}
        </span>
        <SendButton ready={ready} busy={busy} label={t.prompt.button} />
      </div>
    </form>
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
