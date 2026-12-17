"use client";
import { useEffect, useState } from "react";

export type Way = { href: string; label: string };

/** The way back, at the left end of the bar on every page but the front one. It says where it leads.
 *  `from` lists the other pages that lead here: whoever came from one of them goes back to that one. */
export function Back({ href, label, from = [] }: Way & { from?: Way[] }) {
  const [way, setWay] = useState<Way>({ href, label });
  useEffect(() => {
    if (!document.referrer) return;
    const last = new URL(document.referrer);
    const came = last.origin === location.origin && from.find((w) => w.href === last.pathname);
    if (came) setWay(came);
  }, [from]);
  return (
    <a className="back" href={way.href} aria-label={`Back to ${way.label}`}>
      <svg viewBox="0 0 24 24" width={22} height={22} aria-hidden><path d="M20 12H4m7-7-7 7 7 7" /></svg>
      {way.label}
    </a>
  );
}
