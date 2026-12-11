"use client";
import Link from "next/link";
import { useMessages } from "@/lib/ui-language";
import { LanguageSwitch, ShikoLogo } from "./app-header";
import { SiteFooter } from "./site-footer";

/** A plain page of text in the app's frame: About or Privacy, in the chosen language. */
export function InfoPage({ page }: { page: "about" | "privacy" }) {
  const t = useMessages();
  const { title, intro, sections } = t[page];

  return (
    <div className="min-h-dvh bg-deep lg:p-4">
      <div className="relative isolate flex min-h-dvh flex-col overflow-clip bg-night lg:min-h-[calc(100dvh-2rem)] lg:rounded-[28px] lg:shadow-2xl lg:ring-1 lg:ring-white/[0.06]">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 sm:px-8">
          <header className="flex items-center justify-between py-5 lg:py-6">
            <Link href="/" aria-label={t.footer.home} className="rounded-xl">
              <ShikoLogo withName />
            </Link>
            <LanguageSwitch />
          </header>
          <main className="flex flex-col gap-8 py-10 sm:py-14">
            <header className="flex flex-col gap-4">
              <h1 className="bg-[linear-gradient(180deg,#ffffff,#b9c2dc)] bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl">{title}</h1>
              <p className="text-lg leading-relaxed text-ink/80">{intro}</p>
            </header>
            {sections.map((section) => (
              <section key={section.heading} className="flex flex-col gap-2">
                <h2 className="text-lg font-semibold tracking-tight">{section.heading}</h2>
                <p className="leading-relaxed text-muted">{section.body}</p>
              </section>
            ))}
            <Link href="/" className="self-start rounded-xl border border-line bg-raise/60 px-4 py-2.5 text-sm font-semibold transition hover:bg-raise">
              ← {t.footer.home}
            </Link>
          </main>
          <SiteFooter />
        </div>
      </div>
    </div>
  );
}
