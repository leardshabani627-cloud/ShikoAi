"use client";
import type { ReactNode } from "react";
import type { LandingFeature } from "@/lib/landing-messages";
import { useMessages } from "@/lib/ui-language";
import { FactsPicture, ScenesPicture, SoundPicture, VoicePicture } from "./feature-pictures";
import { SectionTitle } from "./section-title";

const PICTURES = [<FactsPicture key="facts" />, <VoicePicture key="voice" />, <ScenesPicture key="scenes" />, <SoundPicture key="sound" />];

/** "What every video gets": four rows, the picture (real ShikoAi output) and the text on alternating sides. */
export function FeatureRows() {
  const t = useMessages();
  const features = t.landing.features;
  return (
    <section aria-labelledby="features" className="mx-auto w-full max-w-6xl py-20 sm:py-28">
      <SectionTitle id="features">{features.title}</SectionTitle>
      <div className="mt-14 flex flex-col gap-20 sm:gap-28">
        {features.rows.map((row, index) => (
          <FeatureRow key={row.kicker} row={row} flip={index % 2 === 1} proof={features.proof}>
            {PICTURES[index]}
          </FeatureRow>
        ))}
      </div>
    </section>
  );
}

function FeatureRow({ row, flip, proof, children }: { row: LandingFeature; flip: boolean; proof: string; children: ReactNode }) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <figure className={`flex min-w-0 flex-col items-center gap-3 ${flip ? "lg:order-2" : ""}`}>
        {children}
        <figcaption className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" />
          {proof}
        </figcaption>
      </figure>
      <div className="flex flex-col gap-3 text-center lg:text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{row.kicker}</p>
        <h3 className="text-2xl font-semibold leading-tight tracking-tight text-balance sm:text-3xl">{row.title}</h3>
        <p className="mx-auto max-w-lg text-base leading-relaxed text-muted lg:mx-0 sm:text-lg">{row.body}</p>
      </div>
    </article>
  );
}
