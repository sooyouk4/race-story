"use client";
import { useEffect, useRef, useState } from "react";
import { setFilms, useFilms } from "@/lib/films";
import { useProgress } from "@/lib/useProgress";

/** The first thing anyone sees: races cut into fifteen seconds, with the name across the whole screen.
 *  Scrolling shrinks the film into a frame while the name flies up and becomes the one in the bar. */
export function Opening({ text, children }: { text: string; children: React.ReactNode }) {
  const [ref, scrolled] = useProgress<HTMLDivElement>();
  // For someone who asked their device for less motion, the opening is a plain picture that scrolls away
  const [calm, setCalm] = useState(false);
  useEffect(() => { setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const p = calm ? 0 : scrolled;
  const film = useRef<HTMLVideoElement>(null), name = useRef<HTMLHeadingElement>(null);
  const { playing } = useFilms();
  const k = 1 - (1 - p) ** 2;

  useEffect(() => {
    const v = film.current!;
    if (!v.src) v.src = `/home/opening${window.innerWidth < 768 ? "-720" : ""}.mp4`;
    if (playing && p < 1) v.play().catch(() => {}); else v.pause();
  }, [playing, p < 1]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = name.current!, big = parseFloat(getComputedStyle(el).fontSize);
    const middle = el.offsetTop + el.offsetHeight / 2;
    el.style.transform = `translateY(${k * (28 - middle)}px) scale(${1 - k * (1 - 16 / big)})`;
  }, [k]);

  return (
    <div ref={ref} className="opening" style={{ "--k": k.toFixed(4) } as React.CSSProperties}>
      <div className="opening-stage">
        <div className="opening-film">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/opening.jpg" alt="" />
          <video ref={film} muted loop playsInline preload="auto" aria-hidden tabIndex={-1} />
        </div>
        <div className="opening-copy wrap">
          <div className="opening-say" inert={p > 0.4}>
            <p>{text}</p>
            <div className="front-acts">{children}<button className="btn plain" onClick={() => setFilms({ playing: !playing })}>{playing ? "Pause film" : "Play film"}</button></div>
          </div>
          <h1 ref={name}>Race Story</h1>
        </div>
      </div>
    </div>
  );
}
