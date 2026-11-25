"use client";
import { useMessages } from "@/lib/ui-language";

export function Hero() {
  const t = useMessages();

  return (
    <div className="pb-6 pt-4">
      <h1 className="text-[2rem] font-bold leading-[1.1] tracking-tight sm:text-4xl">{t.headline}</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">{t.tagline}</p>
    </div>
  );
}
