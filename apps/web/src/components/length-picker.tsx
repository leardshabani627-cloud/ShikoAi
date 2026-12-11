"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useMessages } from "@/lib/ui-language";

const LENGTHS = [15, 20, 30] as const;

/**
 * The longest the video may be (the voice decides the exact length): a chip that opens a small dark menu
 * above it. A listbox for screen readers; arrows, Home/End, Enter and Escape work from the keyboard.
 */
export function LengthPicker({ seconds, onChange, align = "right" }: { seconds: number; onChange: (seconds: number) => void; align?: "left" | "right" }) {
  const t = useMessages();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const show = () => {
    setActive(Math.max(0, LENGTHS.findIndex((n) => n === seconds)));
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const choose = (n: number) => {
    onChange(n);
    close(true);
  };

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const outside = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div ref={root} className="relative">
      <LengthChip ref={trigger} seconds={seconds} open={open} listId={id} label={t.prompt.length} onToggle={() => (open ? close(false) : show())} />
      {open && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          tabIndex={-1}
          aria-label={t.prompt.length}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={(event) => onListKey(event, active, setActive, choose, close)}
          className={`length-menu absolute bottom-full z-20 mb-2 w-64 ${align === "left" ? "left-0 origin-bottom-left" : "right-0"} rounded-2xl border border-white/10 bg-panel/95 p-1.5 shadow-[0_24px_60px_-12px_rgb(0_0_0/0.9)] outline-none backdrop-blur-xl`}
        >
          <LengthOptions listId={id} seconds={seconds} active={active} onHover={setActive} onPick={choose} />
        </ul>
      )}
    </div>
  );
}

function onListKey(event: KeyboardEvent, active: number, setActive: (i: number) => void, choose: (n: number) => void, close: (refocus: boolean) => void) {
  const last = LENGTHS.length - 1;
  const moves: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
  const next = moves[event.key];
  if (next !== undefined) {
    event.preventDefault();
    return setActive(next);
  }
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    const picked = LENGTHS[active];
    if (picked) choose(picked);
    return;
  }
  if (event.key === "Escape") return close(true);
  if (event.key === "Tab") close(false);
}

interface LengthChipProps {
  ref: Ref<HTMLButtonElement>;
  seconds: number;
  open: boolean;
  listId: string;
  label: string;
  onToggle: () => void;
}

function LengthChip({ ref, seconds, open, listId, label, onToggle }: LengthChipProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? listId : undefined}
      onClick={onToggle}
      className={`inline-flex h-9 items-center gap-2 rounded-xl border bg-panel/90 pl-1.5 pr-2.5 text-sm text-ink transition hover:border-white/20 ${open ? "border-white/25" : "border-line"}`}
    >
      <LengthIcon />
      <span className="text-muted">{label}</span>
      <span className="font-semibold tabular-nums">{seconds} s</span>
      <svg aria-hidden viewBox="0 0 20 20" className={`size-4 fill-none stroke-muted transition ${open ? "rotate-180" : ""}`} strokeWidth={1.8} strokeLinecap="round">
        <path d="m6 8 4 4 4-4" />
      </svg>
    </button>
  );
}

function LengthIcon() {
  return (
    <span aria-hidden className="grid size-6 place-items-center rounded-lg bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] shadow-[0_4px_12px_-4px_rgb(139_124_246/0.8)]">
      <svg viewBox="0 0 16 16" className="size-3 fill-white">
        <path d="M5 3.5v9l7-4.5z" />
      </svg>
    </span>
  );
}

/** The menu's heading and its three lengths. */
function LengthOptions({ listId, seconds, active, onHover, onPick }: { listId: string; seconds: number; active: number; onHover: (i: number) => void; onPick: (n: number) => void }) {
  const t = useMessages();
  return (
    <>
      <li role="presentation" className="px-3 pb-1.5 pt-2 text-xs font-medium uppercase tracking-wider text-muted">
        {t.prompt.length}
      </li>
      {LENGTHS.map((n, index) => (
        <LengthOption key={n} id={`${listId}-${index}`} seconds={n} selected={n === seconds} active={index === active} onHover={() => onHover(index)} onPick={() => onPick(n)} />
      ))}
    </>
  );
}

interface LengthOptionProps {
  id: string;
  seconds: number;
  selected: boolean;
  active: boolean;
  onHover: () => void;
  onPick: () => void;
}

/** One length: a meter that fills with the length, the seconds and a word for it, and a tick when chosen. */
function LengthOption({ id, seconds, selected, active, onHover, onPick }: LengthOptionProps) {
  const t = useMessages();
  const filled = LENGTHS.indexOf(seconds as (typeof LENGTHS)[number]) + 1;
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      onPointerMove={onHover}
      onClick={onPick}
      className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition ${active ? "bg-white/[0.07]" : ""}`}
    >
      <span aria-hidden className="flex h-5 items-end gap-[3px]">
        {LENGTHS.map((n, i) => (
          <span
            key={n}
            className={`w-[5px] rounded-full ${i < filled ? (selected ? "bg-[linear-gradient(180deg,#a78bfa,#5b8def)]" : "bg-ink/70") : "bg-white/12"}`}
            style={{ height: `${8 + i * 6}px` }}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`text-sm font-semibold tabular-nums ${selected ? "text-white" : "text-ink/90"}`}>{t.prompt.seconds(seconds)}</span>
        <span className="text-xs text-muted">{t.prompt.lengthNote(seconds)}</span>
      </span>
      {selected && (
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-[#a78bfa]" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="m4.5 10.5 3.5 3.5 7.5-8" />
        </svg>
      )}
    </li>
  );
}
