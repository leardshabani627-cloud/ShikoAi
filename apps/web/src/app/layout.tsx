import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// latin-ext as well, for names outside Latin-1; ë and ç are in latin.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "ShikoAi: nga ideja te videoja",
  description: "Shkruaj për çfarë do të jetë videoja dhe merr një video vertikale deri në 30 sekonda, me zë, muzikë dhe skena 3D.",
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
