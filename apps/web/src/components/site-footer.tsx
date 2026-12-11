"use client";
import Link from "next/link";
import { useMessages } from "@/lib/ui-language";

const SOURCE_CODE = "https://github.com/leardshabani627-cloud/ShikoAi";

/** The bottom line of every page: About, Privacy and the source code. */
export function SiteFooter() {
  const t = useMessages();
  const link = "rounded-md transition hover:text-ink focus-visible:text-ink";
  return (
    <footer className="mt-auto flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] py-6 text-sm text-muted sm:flex-row">
      <span>© ShikoAi</span>
      <nav aria-label={t.footer.about} className="flex items-center gap-5">
        <Link href="/about" className={link}>
          {t.footer.about}
        </Link>
        <Link href="/privacy" className={link}>
          {t.footer.privacy}
        </Link>
        <a href={SOURCE_CODE} target="_blank" rel="noreferrer" className={link}>
          {t.footer.code}
        </a>
      </nav>
    </footer>
  );
}
