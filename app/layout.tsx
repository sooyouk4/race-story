import type { Metadata } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import "./globals.css";

const text = Sofia_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-text" });
const head = Sofia_Sans_Extra_Condensed({ subsets: ["latin", "latin-ext"], weight: "900", variable: "--font-head" });

// Shared links need a full address for their picture. Set SITE_URL where the site is hosted.
const site = process.env.SITE_URL ?? "http://localhost:3010";

export const metadata: Metadata = { metadataBase: new URL(site) };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${head.variable}`}>
      <body>{children}</body>
    </html>
  );
}
