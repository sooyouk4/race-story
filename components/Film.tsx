"use client";
import { useEffect, useRef, useState } from "react";
import { setFilms, useFilms } from "@/lib/films";

const FADE = 0.4;

/** A short film over its own first frame. It loads when it is near, runs while it is on screen, and dips to
 *  black between rounds so the loop has no jump. `lead` films fill the screen: they carry the sound, unless `silent`.
 *  `name` is the film's path without `.mp4`; a `-720` copy sits beside it for screens with few pixels. */
export function Film({ name, lead, silent }: { name: string; lead?: boolean; silent?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { playing, sound } = useFilms();
  const [src, setSrc] = useState<string>();
  const [seen, setSeen] = useState(false);
  const [lit, setLit] = useState(false);
  const [dark, setDark] = useState(false);
  const running = useRef(false);

  useEffect(() => {
    const v = ref.current!;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      // A phone is narrow but dense: it needs the large file as much as a laptop does
      const dots = Math.max(window.innerWidth, window.innerHeight) * window.devicePixelRatio;
      setSrc(`${name}${!lead || dots < 1300 ? "-720" : ""}.mp4`);
      near.disconnect();
    }, { rootMargin: "100% 0px" });
    const on = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio >= 0.4), { threshold: [0, 0.4] });
    near.observe(v);
    on.observe(v);
    return () => { near.disconnect(); on.disconnect(); };
  }, [name, lead]);

  useEffect(() => {
    const v = ref.current!;
    running.current = seen && playing;
    if (!src) return;
    if (running.current) {
      v.muted = !(lead && sound);
      // A browser may refuse sound it was not asked for by a click; the picture still has to run
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    } else v.pause();
  }, [src, seen, playing, sound, lead]);

  const again = () => {
    const v = ref.current!;
    v.currentTime = 0;
    setDark(false);
    if (running.current) v.play().catch(() => {});
  };

  return (
    <>
      <video ref={ref} className={lit ? "film lit" : "film"} src={src} muted playsInline preload="auto" aria-hidden tabIndex={-1}
        onPlaying={() => setLit(true)} onEnded={again}
        onTimeUpdate={(e) => setDark(e.currentTarget.duration - e.currentTarget.currentTime < FADE)} />
      <div className={dark ? "film-dip on" : "film-dip"} />
      {lead && (
        <div className="film-keys"><div className="wrap">
          <button onClick={() => setFilms({ playing: !playing })}>{playing ? "Pause" : "Play"}</button>
          {!silent && <button onClick={() => setFilms(sound ? { sound: false } : { sound: true, playing: true })}>{sound ? "Sound off" : "Sound on"}</button>}
        </div></div>
      )}
    </>
  );
}
