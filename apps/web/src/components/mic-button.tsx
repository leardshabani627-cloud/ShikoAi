"use client";

interface MicButtonProps {
  listening: boolean;
  label: string;
  onPress: () => void;
}

/** The round microphone button next to send: red with a soft pulse while the browser listens. */
export function MicButton({ listening, label, onPress }: MicButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={label}
      title={label}
      aria-pressed={listening}
      className={`grid size-9 place-items-center rounded-full transition active:scale-95 ${
        listening ? "mic-pulse bg-danger text-white" : "bg-white/10 text-white/70 hover:bg-white/15 hover:text-white"
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </svg>
    </button>
  );
}
