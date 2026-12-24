"use client";
import { useEffect, useRef, useState } from "react";
import { clamp } from "./race";

/** Milliseconds the scene takes to close most of the distance to the scroll. */
const FOLLOW = 70;

/** How far a tall section has been scrolled through while its stage is pinned, 0 to 1. */
export function useProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    // The scene follows the scroll with a short ease, so a mouse wheel's steps do not show as jumps.
    // A far jump (a link, a reload) and people who ask for less motion get the place at once.
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, at = -1, last = 0;
    const step = (t: number) => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect(), room = Math.max(1, r.height - window.innerHeight);
      const goal = clamp(-r.top / room), left = (goal - at) * room, dt = Math.min(t - last, 50);
      last = t;
      at = still || at < 0 || Math.abs(left) < 0.5 || Math.abs(left) > window.innerHeight * 1.5 ? goal : at + (goal - at) * (1 - Math.exp(-dt / FOLLOW));
      setP(at);
      if (at !== goal) frame = requestAnimationFrame(step);
    };
    const ask = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
    step(performance.now());
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);
  return [ref, p] as const;
}

/** True while the reader is scrolling through the scene, and for a moment after. */
export function useMoving(p: number) {
  const [on, setOn] = useState(false);
  const was = useRef(p);
  useEffect(() => {
    if (was.current === p) return;
    was.current = p;
    setOn(true);
    const rest = setTimeout(() => setOn(false), 140);
    return () => clearTimeout(rest);
  }, [p]);
  return on;
}
