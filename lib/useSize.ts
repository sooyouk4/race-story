"use client";
import { useLayoutEffect, useRef, useState } from "react";

/** Measured size of an element; the fallback is used until the browser has laid it out. */
export function useSize<T extends HTMLElement>(w: number, h: number) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w, h });
  useLayoutEffect(() => {
    // Measured before the first paint, so nothing is seen at the fallback size
    const el = ref.current!, css = getComputedStyle(el);
    setSize({ w: el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight), h: el.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) });
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}
