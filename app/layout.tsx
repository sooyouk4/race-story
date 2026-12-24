import type { Metadata } from "next";
import { Archivo, Sofia_Sans } from "next/font/google";
import "./globals.css";

const text = Sofia_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-text" });
// Headings: one face that can be drawn wide
const wide = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-wide" });

// Shared links need a full address for their picture. Vercel gives the site's own address while it builds;
// set SITE_URL to use another one, such as a domain of my own.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL ?? (host ? `https://${host}` : "http://localhost:3010");

export const metadata: Metadata = { metadataBase: new URL(site) };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${wide.variable}`}>
      <body>{children}</body>
    </html>
  );
}
