"use client";
import { useState } from "react";
import { useMessages } from "@/lib/ui-language";
import { AppHeader, ShikoLogo } from "./app-header";
import { ShikoFlow } from "./shiko-flow";

/**
 * The frame of the page: a dark stage with a soft glow, a slim rail on wide screens (logo, new video),
 * the header and the flow. "New video" starts the flow over (a fresh ShikoFlow).
 */
export function AppShell() {
  const [round, setRound] = useState(0);

  return (
    <div className="min-h-dvh bg-deep lg:p-4">
      <div className="relative isolate flex min-h-dvh overflow-clip bg-night lg:min-h-[calc(100dvh-2rem)] lg:rounded-[28px] lg:shadow-2xl lg:ring-1 lg:ring-white/[0.06]">
        <StageGlow />
        <AppRail onNew={() => setRound((n) => n + 1)} />
        <div className="flex min-w-0 flex-1 flex-col px-4 sm:px-8">
          <AppHeader />
          <main className="flex flex-1 flex-col items-center pb-8">
            <ShikoFlow key={round} />
          </main>
        </div>
      </div>
    </div>
  );
}

function StageGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute left-1/2 top-[8%] h-[28rem] w-[40rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(60_80_150/0.28),transparent)]" />
    </div>
  );
}

function AppRail({ onNew }: { onNew: () => void }) {
  const t = useMessages();
  return (
    <nav aria-label="ShikoAi" className="sticky top-7 my-3 ml-3 hidden h-[calc(100dvh-3.5rem)] w-16 shrink-0 flex-col items-center gap-6 self-start rounded-2xl bg-white/[0.025] py-5 lg:flex">
      <ShikoLogo />
      <button
        type="button"
        onClick={onNew}
        title={t.newVideo}
        aria-label={t.newVideo}
        className="mt-auto mb-auto grid size-10 place-items-center rounded-xl text-muted transition hover:bg-white/5 hover:text-ink"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round">
          <path d="M10 4.5v11M4.5 10h11" />
        </svg>
      </button>
    </nav>
  );
}
