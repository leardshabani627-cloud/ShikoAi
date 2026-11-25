"use client";
import { useEffect, useState } from "react";
import { useMessages, useUiLanguage } from "@/lib/ui-language";
import { useProductReading, useVideoMaking, type MakeOptions } from "@/lib/use-make-video-flow";
import { useVideoJob } from "@/lib/use-video-job";
import { ErrorNote } from "./error-note";
import { LinkStep } from "./link-step";
import { MakeProgress } from "./make-progress";
import { ProductEditor } from "./product-editor";
import { Button, Section } from "./ui";
import { LanguageStep, StyleStep } from "./video-options";
import { VideoResult } from "./video-result";

/** The whole flow on one page: link → product → style and platform → language → video. */
export function ShikoFlow() {
  const t = useMessages();
  const uiLanguage = useUiLanguage();
  const product = useProductReading();
  const making = useVideoMaking();
  const [chosen, setChosen] = useState<Partial<MakeOptions>>({});
  const choose = (change: Partial<MakeOptions>) => setChosen((current) => ({ ...current, ...change }));
  // The video's language follows the page's until the user picks one.
  const options: MakeOptions = { style: chosen.style ?? "ai", platform: chosen.platform ?? "tiktok", lang: chosen.lang ?? uiLanguage };

  useEffect(() => {
    if (making.jobId) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [making.jobId]);

  if (making.jobId) {
    const startOver = () => {
      making.clear();
      product.reset();
    };
    return <MakingPanel jobId={making.jobId} onRemake={making.clear} onStartOver={startOver} />;
  }

  const make = async () => {
    if (!product.draft) return;
    const valid = await making.make(product.draft, options);
    if (!valid) document.getElementById("product-name")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="flex flex-col gap-4">
      <LinkStep link={product.link} onLinkChange={product.setLink} onRead={product.read} reading={product.reading} error={product.error} />
      {product.draft && (
        <>
          <ProductEditor draft={product.draft} onChange={product.setDraft} invalid={making.invalid} />
          <StyleStep options={options} onChange={choose} />
          <LanguageStep options={options} onChange={choose} />
          <Section step={5} title={t.make.button}>
            <div className="flex flex-col gap-3">
              <Button variant="accent" busy={making.starting} onClick={make}>
                {t.make.button}
              </Button>
              {making.error && <ErrorNote error={making.error} />}
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

/** While the video is made, and after: progress, then the player, or a friendly error. */
function MakingPanel({ jobId, onRemake, onStartOver }: { jobId: string; onRemake: () => void; onStartOver: () => void }) {
  const t = useMessages();
  const { view, error } = useVideoJob(jobId);
  const failure = error ?? (view?.status === "failed" ? view.error : undefined);
  const video = view?.video;

  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(19,18,21,0.04)] sm:p-6">
      {view && video ? (
        <VideoResult job={{ ...view, video }} onRemake={onRemake} onStartOver={onStartOver} />
      ) : failure ? (
        <div className="flex flex-col gap-3">
          <ErrorNote error={failure} />
          <Button onClick={onRemake}>{t.make.remake}</Button>
          <Button variant="ghost" onClick={onStartOver}>
            {t.make.another}
          </Button>
        </div>
      ) : (
        <MakeProgress job={view} />
      )}
    </section>
  );
}
