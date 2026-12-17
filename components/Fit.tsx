"use client";
import { useLayoutEffect, useRef } from "react";

/** One line of type as wide as its box, but never taller than it. */
export function Fit({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!, box = el.parentElement!;
    const size = () => {
      el.style.fontSize = "100px";
      const wide = (100 * box.clientWidth) / el.offsetWidth, tall = box.clientHeight / 0.74; // capitals are 0.74 of the size
      el.style.fontSize = `${Math.min(wide, tall)}px`;
    };
    size();
    document.fonts.ready.then(() => { if (el.isConnected) size(); });
    const watch = new ResizeObserver(size);
    watch.observe(box);
    return () => watch.disconnect();
  }, [children]);
  return <span ref={ref} className="fit">{children}</span>;
}
