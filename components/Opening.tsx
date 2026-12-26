"use client";
import { useEffect, useRef, useState } from "react";
import { setFilms, useFilms } from "@/lib/films";

const UPRIGHT = "(max-aspect-ratio: 4/5)";

/** The first thing anyone sees: cars going past a grandstand at night, with the title in one corner.
 *  The picture and the film are generated (design/shots/home), with no advertising in them; the recordings used before are in
 *  design/shots/before-2026-12-26-home. An upright screen gets the upright version. */
export function Opening({ title, text, below, children }: { title: [string, string]; text: string; below: React.ReactNode; children: React.ReactNode }) {
  const film = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(true);
  const { playing } = useFilms();

  useEffect(() => {
    const v = film.current!;
    const on = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    on.observe(v);
    return () => on.disconnect();
  }, []);
  useEffect(() => {
    const v = film.current!;
    if (!v.src) v.src = `/home/opening${window.matchMedia(UPRIGHT).matches ? "-tall" : ""}.mp4`;
    if (playing && seen) v.play().catch(() => {}); else v.pause();
  }, [playing, seen]);

  return (
    <header className="opening">
      <picture>
        <source media={UPRIGHT} srcSet="/home/opening-tall.jpg" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/opening.jpg" alt="Racing cars coming through a corner at night, seen over the heads and phones of the crowd in a grandstand" />
      </picture>
      <video ref={film} muted loop playsInline preload="auto" aria-hidden tabIndex={-1} />
      <div className="opening-copy">
        <h1>{title[0]} <span>{title[1]}</span></h1>
        <div className="opening-say">
          <p>{text}</p>
          <div className="acts">
            {children}
            <button className="btn plain film-key" onClick={() => setFilms({ playing: !playing })}>{playing ? "Pause film" : "Play film"}</button>
          </div>
        </div>
      </div>
      {below}
    </header>
  );
}
