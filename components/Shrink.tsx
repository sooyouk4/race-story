"use client";
import { useProgress } from "@/lib/useProgress";

/** The opening picture, held in place while it shrinks into a frame, then carried up with the page.
 *  The words on it fade first, so the frame ends as a picture alone. */
export function Shrink({ children }: { children: React.ReactNode }) {
  const [ref, p] = useProgress<HTMLDivElement>();
  const k = 1 - (1 - p) ** 2; // fast at first, settling into the frame
  return (
    <div ref={ref} className="shrink" style={{ "--k": k.toFixed(4) } as React.CSSProperties}>
      <div className="shrink-stage">{children}</div>
    </div>
  );
}
