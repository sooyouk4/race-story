"use client";
import { useEffect, useRef, useState } from "react";

/** Measured size of an element; the fallback is used until the browser has laid it out. */
export function useSize<T extends HTMLElement>(w: number, h: number) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w, h });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}
