"use client";
import { useEffect, useRef, useState } from "react";
import { Fit } from "./Fit";
import { bigCar, onTeam, teamStyle } from "@/lib/livery";
import { ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";

/** The five start lights come on one by one, go out together, and then the number runs to the real result. */
const LIGHT = 260, HOLD = 520, RUN = 60;
const places = (n: number) => `${n} ${n > 1 ? "places" : "place"}`;

/** Before the race is shown: only the start is known, and the reader picks the place they think one driver finishes in. */
export function Guess({ first, form, watch }: { first: string; form: Record<string, (number | null)[]>; watch: (code: string) => void }) {
  const { drivers, driver, surname, meta } = useRace();
  const N = drivers.length;
  const grid = [...drivers].sort((a, b) => a.grid - b.grid).map((d) => d.code);
  const [me, setMe] = useState(first);
  const [place, setPlace] = useState<number | null>(null);
  const [gone, setGone] = useState(false); // the guess is that the car does not finish
  const [step, setStep] = useState<"ask" | "lights" | "run" | "told">("ask");
  const [lit, setLit] = useState(0);
  const [at, setAt] = useState(0); // the place the number shows while it runs
  const [asked, setAsked] = useState([first]);
  const title = useRef<HTMLHeadingElement>(null);

  const d = driver(me), from = d.grid, asking = step === "ask", told = step === "told";

  useEffect(() => {
    if (step !== "lights" && step !== "run") return;
    const to = d.finish, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const end = () => { setStep("told"); title.current?.focus({ preventScroll: true }); };
    const next = () => {
      if (still || (step === "run" && (!to || at === to))) return end();
      if (step === "run") return setAt(at + Math.sign(to! - at));
      if (lit < 5) return setLit(lit + 1);
      setAt(from); setStep("run");
    };
    const t = setTimeout(next, still ? 0 : step === "run" ? RUN : lit < 5 ? LIGHT : HOLD);
    return () => clearTimeout(t);
  }, [step, lit, at, d.finish, from]);

  const choose = (code: string) => {
    setMe(code); setPlace(null); setGone(false); setLit(0); setStep("ask");
    setAsked((a) => [...a, code]);
  };
  const another = () => {
    const left = grid.filter((c) => !asked.includes(c)), some = left.length ? left : grid.filter((c) => c !== me);
    choose(some[Math.floor(Math.random() * some.length)]);
  };

  const last = form[me]?.map((f) => (f ? ordinal(f) : "did not finish"));
  const off = d.finish && place ? Math.abs(place - d.finish) : 0;
  const right = gone ? !d.finish : !!d.finish && !off;
  const said = right ? "That is exactly what you said." : gone ? "You said the car would not finish." : `You said ${ordinal(place ?? 1)}${d.finish ? `, ${places(off)} off` : ""}.`;
  const result = d.finish ? `${d.name} started ${ordinal(from)} and finished ${ordinal(d.finish)}.`
    : `${d.name} started ${ordinal(from)} and did not finish. ${d.laps ? `The car stopped after ${d.laps} ${d.laps > 1 ? "laps" : "lap"}.` : "The car stopped on the first lap."}`;
  const shown = step === "run" ? at : told ? d.finish : null;

  return (
    <main className={`guess team ${step}`} style={{ ...teamStyle(d.team), "--all": N } as React.CSSProperties} data-on={onTeam(d.team)}>
      <h1 className="guess-ask" ref={title} tabIndex={-1} aria-live="polite">
        {told ? <>{result} {said}</> : <>{meta.circuit} {meta.year}. Where will {d.name} finish?</>}
      </h1>
      <p className="guess-hint">{told ? " " : `Starts ${ordinal(from)}.${last?.length ? ` Last ${last.length > 1 ? `${last.length} races` : "race"}: ${last.join(", ")}.` : ""}`}</p>
      <div className="guess-name" aria-hidden><Fit>{shown ? ordinal(shown) : told ? "Out" : surname(me)}</Fit></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={me} className={told && !d.finish ? "guess-car out" : "guess-car"} src={bigCar(d.team)} alt="" width={1174} height={419} draggable={false} />

      <fieldset className="guess-grid num" disabled={!asking} style={{ "--n": Math.ceil(N / 2) } as React.CSSProperties}>
        <legend>{`Place where ${surname(me)} finishes`}</legend>
        {drivers.map((_, i) => {
          const p = i + 1;
          return (
            <label key={p} className={shown === p ? "real" : undefined}>
              <input type="radio" name="place" value={p} checked={!gone && place === p} onChange={() => { setPlace(p); setGone(false); }} aria-label={ordinal(p)} />
              <span>{p}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="guess-acts">
        {told ? <>
          <button className="btn" onClick={() => watch(me)}>See how it happened</button>
          <button className="btn plain" onClick={another}>Guess another driver</button>
        </> : asking ? <>
          <button className="btn" disabled={!place && !gone} onClick={() => setStep("lights")}>{gone ? "Guess not finishing" : place ? `Guess ${ordinal(place)}` : "Pick a place"}</button>
          <button className="btn plain" aria-pressed={gone} onClick={() => { setGone(!gone); setPlace(null); }}>The car won’t finish</button>
          <button className="btn plain" onClick={() => watch(me)}>Watch without guessing</button>
        </> : <div className="guess-lights" role="img" aria-label="Start lights">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={step === "lights" && lit >= n ? "on" : undefined} />)}</div>}
        <label>Driver <select value={me} disabled={!asking && !told} onChange={(e) => choose(e.target.value)}>{grid.map((c) => <option key={c} value={c}>{driver(c).name}</option>)}</select></label>
      </div>
    </main>
  );
}
