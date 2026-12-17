"use client";
import { useEffect, useRef, useState } from "react";
import { Car } from "./Car";
import { clamp, ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { useSize } from "@/lib/useSize";

/** How long the cars take to drive to where they really finished. */
const DRIVE = 1400;
const places = (n: number) => `${n} ${n > 1 ? "places" : "place"}`;

/** Before the race is shown: only the start is known, and the reader drags one car to where they think it finishes.
 *  Then the whole field drives to the real result. First is on the right, the way the cars face. */
export function Guess({ first, form, watch }: { first: string; form: Record<string, (number | null)[]>; watch: (code: string) => void }) {
  const { drivers, driver, surname, meta } = useRace();
  const N = drivers.length;
  const grid = [...drivers].sort((a, b) => a.grid - b.grid).map((d) => d.code);
  const [me, setMe] = useState(first);
  const [place, setPlace] = useState(grid.indexOf(first) + 1);
  const [gone, setGone] = useState(false); // the guess is that the car does not finish
  const [step, setStep] = useState<"ask" | "drive" | "told">("ask");
  const [asked, setAsked] = useState([first]);
  const [track, { w }] = useSize<HTMLDivElement>(0, 0);
  const held = useRef(false), title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step !== "drive") return;
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => { setStep("told"); title.current?.focus({ preventScroll: true }); }, quick ? 0 : DRIVE);
    return () => clearTimeout(t);
  }, [step]);

  const d = driver(me), asking = step === "ask";
  const real = drivers.indexOf(d) + 1; // drivers come in the order of the result, those who did not finish last
  const rows = w < 700 ? 4 : 2, big = w < 700 ? 84 : 136, slot = (w - big) / (N - 1);
  const x = (p: number) => big / 2 + (N - p) * slot;
  const small = slot * rows * 0.88, row = small * 0.4 + (w < 700 ? 8 : 12), field = rows * row;

  const choose = (code: string) => {
    setMe(code); setPlace(grid.indexOf(code) + 1); setGone(false); setStep("ask");
    setAsked((a) => [...a, code]);
  };
  const another = () => {
    const left = grid.filter((c) => !asked.includes(c)), from = left.length ? left : grid.filter((c) => c !== me);
    choose(from[Math.floor(Math.random() * from.length)]);
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setPlace(clamp(Math.round(N - (at - big / 2) / slot), 1, N));
  };
  const key = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: place - 1, ArrowUp: place - 1, ArrowLeft: place + 1, ArrowDown: place + 1, Home: N, End: 1 }[e.key];
    if (!asking || to === undefined) return;
    e.preventDefault(); setPlace(clamp(to, 1, N));
  };

  // Everyone else keeps their starting order and makes room, until the answer puts all of them where they finished
  const others = grid.filter((c) => c !== me);
  const at = (code: string, i: number) => (asking ? i + (i + 1 >= place ? 2 : 1) : drivers.findIndex((v) => v.code === code) + 1);
  const mine = asking ? place : real;
  const last = form[me]?.map((f) => (f ? ordinal(f) : "did not finish"));
  const off = Math.abs(place - real);
  const said = gone ? "You said the car would not finish." : d.finish && !off ? "That is exactly what you said." : d.finish ? `You said ${ordinal(place)}, ${places(off)} off.` : `You said ${ordinal(place)}.`;

  return (
    <main className={`guess wrap ${step}`} style={{ "--drive": `${DRIVE}ms` } as React.CSSProperties}>
      <div className="guess-say">
        <p className="guess-race">{meta.circuit} {meta.year}</p>
        <h1 className="display" ref={title} tabIndex={-1} aria-live="polite">
          {step === "told" ? (d.finish ? `${surname(me)} finishes ${ordinal(d.finish)}` : `${surname(me)} does not finish`) : `Where will ${surname(me)} finish?`}
        </h1>
        <p className="guess-hint">
          {step === "told"
            ? `${d.finish ? "" : d.laps ? `The car stops after ${d.laps} ${d.laps > 1 ? "laps" : "lap"}. ` : "The car stops on the first lap. "}${gone && !d.finish ? "That is exactly what you said." : said}`
            : `Starts ${ordinal(grid.indexOf(me) + 1)} of ${N}.${last?.length ? ` Last ${last.length > 1 ? `${last.length} races` : "race"}: ${last.join(", ")}.` : ""}`}
          {step !== "told" && <span>Drag the car to your guess</span>}
        </p>
      </div>

      <div className="guess-track num" ref={track} role="slider" tabIndex={asking ? 0 : -1} aria-disabled={!asking} aria-orientation="horizontal"
        aria-label={`Where ${surname(me)} finishes`} aria-valuemin={1} aria-valuemax={N} aria-valuenow={mine} aria-valuetext={ordinal(mine)}
        onKeyDown={key}
        onPointerDown={(e) => { if (!asking || e.button) return; held.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => { if (held.current) move(e); }}
        onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}>
        {/* Drawn once the width is known, so no car sets off from the wrong place */}
        {w > 0 && <><div className="guess-field" style={{ height: field }}>
          {others.map((c, i) => {
            const p = at(c, i);
            return <Car key={c} code={c} className={!asking && !driver(c).finish ? "out" : undefined}
              style={{ width: small, transform: `translate(${x(p) - small / 2}px, ${((p - 1) % rows) * row}px)` }} />;
          })}
        </div>
        <div className="guess-lane">
          <div className={!asking && !d.finish ? "guess-car out" : "guess-car"} style={{ width: big, transform: `translateX(${x(mine) - big / 2}px)` }}>
            <Car key={me} code={me} />
            <span className="sub" aria-hidden>{step === "drive" ? "" : step === "told" && !d.finish ? "Out" : ordinal(mine)}</span>
          </div>
        </div>
        <div className="guess-scale small" aria-hidden>
          {Array.from({ length: N }, (_, n) => n + 1).map((p) => (
            <span key={p} className={p === 1 || p === N || (p % 5 === 0 && N - p > 1) ? "named" : undefined} style={{ transform: `translateX(${x(p)}px)` }}><i>{p === 1 || p === N ? ordinal(p) : p}</i></span>
          ))}
          {!asking && !gone && <b style={{ transform: `translateX(${clamp(x(place), 36, w - 36)}px)` }}><i>Your guess</i></b>}
        </div></>}
      </div>

      <div className="guess-acts">
        {step === "told" ? <>
          <button className="btn" onClick={() => watch(me)}>Watch how it happened</button>
          <button className="btn plain" onClick={another}>Guess another driver</button>
        </> : <>
          <button className="btn" disabled={!asking} onClick={() => setStep("drive")}>Check my guess</button>
          <button className="btn plain" disabled={!asking} onClick={() => { setGone(true); setStep("drive"); }}>The car won’t finish</button>
          <button className="btn plain" disabled={!asking} onClick={() => watch(me)}>Watch without guessing</button>
        </>}
        <label>Driver <select value={me} disabled={step === "drive"} onChange={(e) => choose(e.target.value)}>{grid.map((c) => <option key={c} value={c}>{driver(c).name}</option>)}</select></label>
      </div>
    </main>
  );
}
