// Small building blocks shared by the steps: a numbered section, buttons, a field and choice chips.
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Section({ step, title, hint, children }: { step: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(19,18,21,0.04)] sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">
          {step}
        </span>
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

type ButtonVariant = "primary" | "accent" | "secondary" | "ghost";

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: "bg-ink text-white hover:bg-ink/90",
  accent: "bg-accent text-white hover:bg-accent/90",
  secondary: "border border-line bg-white text-ink hover:bg-paper",
  ghost: "text-muted hover:text-ink",
};

export function Button({
  variant = "primary",
  busy = false,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      aria-busy={busy}
      className={`inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-semibold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_STYLES[variant]} ${className}`}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden className={`${className} animate-spin rounded-full border-2 border-current border-t-transparent`} />;
}

export function Field({ label, error, htmlFor, children }: { label: string; error?: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-muted">
        {label}
      </label>
      {children}
      {error && <p className="text-sm font-medium text-accent">{error}</p>}
    </div>
  );
}

/** Text input and select look. Red ring when the field needs fixing. */
export const inputClass = (invalid = false) =>
  `h-12 w-full rounded-xl border bg-white px-3.5 text-base outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10 ${
    invalid ? "border-accent ring-2 ring-accent/15" : "border-line"
  }`;

export interface Choice<T extends string> {
  value: T;
  label: string;
  note?: string;
}

/** One of a few options, as large tappable chips (a radio group for screen readers). */
export function ChoiceChips<T extends string>({
  label,
  choices,
  value,
  onChange,
  columns = 2,
}: {
  label: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: 2 | 4;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-2 ${columns === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}>
      {choices.map((choice) => {
        const selected = choice.value === value;
        return (
          <button
            key={choice.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(choice.value)}
            className={`flex min-h-13 flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
              selected ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"
            }`}
          >
            <span className="font-semibold">{choice.label}</span>
            {choice.note && <span className={`text-xs ${selected ? "text-white/70" : "text-muted"}`}>{choice.note}</span>}
          </button>
        );
      })}
    </div>
  );
}
