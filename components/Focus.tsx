"use client";
import { useEffect, useRef, useState } from "react";
import { clamp } from "@/lib/race";

/** One sentence that comes into focus a word at a time as it rises up the screen.
 *  Every word is sharp until the script runs, and stays sharp when motion is turned down. */
export function Focus({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [q, setQ] = useState<number | null>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const r = ref.current!.getBoundingClientRect(), h = window.innerHeight;
      // Starts when the sentence comes up from the bottom, done by the time it is a little above the middle
      setQ(clamp((h * 0.9 - r.top) / (h * 0.5)));
    };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  }, []);
  const words = text.split(" ");
  return (
    <p ref={ref} className="sub focus">
      {words.map((w, i) => {
        const s = q == null ? 1 : clamp(q * (words.length + 3) - i, 0, 3) / 3; // each word takes three words' time
        return <span key={i} style={{ opacity: 0.15 + 0.85 * s, filter: s < 1 ? `blur(${((1 - s) * 8).toFixed(1)}px)` : undefined }}>{w}{i < words.length - 1 ? " " : ""}</span>;
      })}
    </p>
  );
}
