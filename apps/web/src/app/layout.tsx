import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// latin-ext as well, for names outside Latin-1; ë and ç are in latin.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

const TITLE = "ShikoAi: nga ideja te videoja";
const DESCRIPTION = "Shkruaj për çfarë do të jetë videoja dhe merr një video vertikale deri në 30 sekonda, me zë, muzikë dhe skena 3D.";

// Where the site lives, so link previews get full URLs (the share image is app/opengraph-image.jpg).
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "ShikoAi",
  openGraph: { type: "website", siteName: "ShikoAi", title: TITLE, description: DESCRIPTION, locale: "sq_AL", alternateLocale: ["en_US"] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#060a16",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="sq" className={inter.variable}>
      <body className="min-h-dvh bg-night font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
