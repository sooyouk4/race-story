import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dm = DM_Sans({ subsets: ["latin"], variable: "--font-dm" });

// Shared links need a full address for their picture. Set SITE_URL where the site is hosted.
const site = process.env.SITE_URL ?? "http://localhost:3010";

export const metadata: Metadata = { metadataBase: new URL(site) };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dm.variable}>
      <body>{children}</body>
    </html>
  );
}
