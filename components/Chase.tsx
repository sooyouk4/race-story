"use client";
import { useMemo, useRef, useState } from "react";
import { Car } from "./Car";
import { clamp, lerp } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Block, beat, fill } from "@/lib/story";
import { useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Config = Extract<Block, { type: "chase" }>;
/** Scroll up to DRAW is the reader's turn; the recorded laps play between DRAW and END. */
const DRAW = 0.14, END = 0.94;
type Pt = [lap: number, gap: number];

/** The gap at any point along a line, between its points as well. */
const at = (line: Pt[], lap: number) => {
  const i = line.findIndex(([l]) => l >= lap);
  if (i <= 0) return line.at(i)![1];
  const [a, b] = [line[i - 1], line[i]];
  return lerp(a[1], b[1], (lap - a[0]) / (b[0] - a[0]));
};
/** The line as far as `lap`, with one point per lap end and one where it stops. */
const until = (line: Pt[], lap: number): Pt[] => [...line.filter(([l]) => l < lap), [lap, at(line, lap)]];
/** The first lap end at which the line has the story's driver in front. */
const leadLap = (line: Pt[]) => line.find(([l, s]) => Number.isInteger(l) && s < 0)?.[0];

/** The chart's scale, and the race's real line: seconds the rival is ahead at the end of each lap, negative once the hero leads. */
function chart({ from: FROM, ahead: AHEAD, behind: BEHIND }: Config, LAPS: number, hero: number[], rival: number[]) {
  const real: Pt[] = Array.from({ length: LAPS - FROM + 1 }, (_, i) => [FROM + i, hero[FROM + i - 1] - rival[FROM + i - 1]]);
  const X = (lap: number) => 4 + ((lap - FROM) / (LAPS - FROM)) * 92;
  /** Up is ahead: the hero starts below the rival's line and climbs to it. */
  const Y = (s: number) => ((s - AHEAD) / (BEHIND - AHEAD)) * 100;
  const path = (pts: Pt[]) => pts.map(([l, s], i) => `${i ? "L" : "M"}${X(l).toFixed(2)} ${Y(s).toFixed(2)}`).join("");
  /** Moves the end of a drawn line. Forward adds to it, backward takes it back. */
  function drawTo(line: Pt[], lap: number, gap: number): Pt[] {
    const end = line.at(-1)!;
    if (lap <= FROM) return [real[0]];
    const kept = lap > end[0] ? line.filter(([l]) => Number.isInteger(l)) : line.filter(([l]) => l < lap && Number.isInteger(l));
    const a = lap > end[0] ? end : kept.at(-1)!;
    for (let l = kept.at(-1)![0] + 1; l < lap; l++) kept.push([l, lerp(a[1], gap, (l - a[0]) / (lap - a[0]))]);
    return [...kept, [lap, gap]];
  }
  return { real, X, Y, path, drawTo };
}

export function Chase(c: Config) {
  const { LAPS, driver, surname, hero, rival } = useRace();
  const { real, X, Y, path, drawTo } = useMemo(() => chart(c, LAPS, driver(hero).gap as number[], driver(rival).gap as number[]), [c, LAPS, driver, hero, rival]);
  const { from: FROM, ahead: AHEAD, behind: BEHIND, most: MOST, least: LEAST } = c;
  const [ref, p] = useProgress<HTMLElement>();
  const [plot, { w, h }] = useSize<HTMLDivElement>(1200, 560);
  const [guess, setGuess] = useState<Pt[]>([real[0]]);
  const hold = useRef<{ dx: number; dy: number } | null>(null);
  const [me, them] = [surname(hero), surname(rival)];

  const drawing = p < DRAW;
  const tip = guess.at(-1)!;
  const started = guess.length > 1, done = tip[0] === LAPS;
  const lap = drawing ? tip[0] : FROM + clamp((p - DRAW) / (END - DRAW)) * (LAPS - FROM);
  const line = drawing ? guess : until(real, lap);
  const now = line.at(-1)![1];
  const over = !drawing && lap === LAPS;

  // The car points along the line, averaged over a lap so it turns instead of snapping at each lap end
  const track = drawing ? guess : real;
  const [a, b] = [clamp(lap - (drawing ? 1.2 : 0.6), FROM, LAPS), clamp(lap + 0.6, FROM, drawing ? lap : LAPS)];
  const deg = b - a < 0.05 ? 0 : (Math.atan2(((Y(at(track, b)) - Y(at(track, a))) / 100) * h, ((X(b) - X(a)) / 100) * w) * 180) / Math.PI;

  const put = (e: React.PointerEvent) => {
    const r = plot.current!.getBoundingClientRect();
    const x = ((e.clientX + hold.current!.dx - r.left) / r.width) * 100, y = ((e.clientY + hold.current!.dy - r.top) / r.height) * 100;
    const l = clamp(FROM + ((x - 4) / 92) * (LAPS - FROM), FROM, LAPS), s = clamp(AHEAD + (y / 100) * (BEHIND - AHEAD), MOST, LEAST);
    setGuess((g) => drawTo(g, l > LAPS - 0.4 ? LAPS : l, s));
  };
  const grab = (e: React.PointerEvent) => {
    const onCar = (e.target as Element).closest(".grip");
    // A finger has to take the car itself, so that the rest of the chart still scrolls the page
    if (!drawing || e.button !== 0 || (!onCar && e.pointerType !== "mouse")) return;
    const r = plot.current!.getBoundingClientRect();
    hold.current = onCar ? { dx: r.left + (X(tip[0]) / 100) * r.width - e.clientX, dy: r.top + (Y(tip[1]) / 100) * r.height - e.clientY } : { dx: 0, dy: 0 };
    plot.current!.setPointerCapture(e.pointerId);
    if (!onCar) put(e);
  };
  const drop = () => { hold.current = null; };
  const key = (e: React.KeyboardEvent) => {
    const move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[e.key];
    if (!move || !drawing) return;
    e.preventDefault();
    if (!started && move[0] === 0) return;
    const l = clamp(move[0] < 0 ? Math.ceil(tip[0]) - 1 : move[0] > 0 ? Math.floor(tip[0]) + 1 : tip[0], FROM, LAPS);
    setGuess(drawTo(guess, l, move[0] < 0 ? at(guess, l) : clamp(tip[1] + move[1], MOST, LEAST)));
  };

  /** Plays the laps by scrolling through them, so the reader can stop or rewind at any point. */
  const play = () => {
    const el = ref.current!;
    const top = window.scrollY + el.getBoundingClientRect().top, room = el.offsetHeight - window.innerHeight;
    const from = window.scrollY, to = Math.ceil(top + room * (END + 0.02));
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 9000;
    const stop = new AbortController();
    for (const t of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(t, () => stop.abort(), { passive: true, signal: stop.signal });
    const t0 = performance.now();
    const step = (t: number) => {
      if (stop.signal.aborted) return;
      const k = ms ? clamp((t - t0) / ms) : 1;
      window.scrollTo({ top: lerp(from, to, k), behavior: "instant" });
      if (k < 1) requestAnimationFrame(step); else stop.abort();
    };
    requestAnimationFrame(step);
  };

  const mine = leadLap(guess);
  const yours = mine ? fill(c.passed, { lap: mine }) : c.stayed;
  const text = !drawing ? (over && done ? `${c.end} ${mine ? fill(c.saidLap, { lap: mine }) : c.saidStayed}` : beat(c.beats, Math.round(lap)))
    : done ? yours
    : c.intro;
  const title = drawing && !started ? c.ask : `${Math.abs(now).toFixed(1)} seconds ${now >= 0 ? "behind" : "ahead"}`;

  return (
    <section className="scene" ref={ref} style={{ "--len": 6 } as React.CSSProperties}>
      <div className="stage"><div className="wrap chase">
        <div className="top">
          <div>
            <div className="label num quiet">{drawing && started ? "Your guess, lap" : "Lap"} {Math.round(lap)}</div>
            <h3 className="heading num" style={{ marginTop: 12 }}>{title}</h3>
          </div>
          <div className="say">
            <p>{text}</p>
            {drawing && done && <div className="acts">
              <button className="btn" onClick={play}>Show the race</button>
              <button className="btn plain" onClick={() => setGuess([real[0]])}>Draw again</button>
            </div>}
          </div>
        </div>
        <div className={drawing ? "plot draw" : "plot"} ref={plot} onPointerDown={grab} onPointerMove={(e) => hold.current && put(e)} onPointerUp={drop} onPointerCancel={drop}>
          <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={c.chart}>
            {c.lines.map((s) => <path key={s} d={`M0 ${Y(s)}H100`} stroke="var(--line)" />)}
            <path d={`M0 ${Y(0)}H100`} stroke="var(--slate)" />
            {!drawing && started && <path d={path(guess)} stroke="var(--muted)" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />}
            <path d={path(line)} stroke="var(--white)" strokeWidth={2} />
            <path d={`M${X(lap)} ${Y(now)}V${Y(0)}`} stroke="var(--slate)" strokeDasharray="4 4" />
          </svg>
          {c.lines.map((s) => <span key={s} className="y small num" style={{ top: `${Y(s)}%` }}>{s} s</span>)}
          <span className="y small num" style={{ top: `${Y(0)}%` }}>0 s</span>
          {(drawing || lap > c.sides[0]) && <div className={lap < c.sides[1] ? "sides small far" : "sides small"} style={{ top: `${Y(0)}%` }}><span>Ahead of {them}</span><span>Behind {them}</span></div>}
          {[FROM + 1, ...c.ticks, LAPS].map((l, i) => <span key={l} className="x small num" style={{ left: `${X(l)}%` }}>{i === 0 ? `Lap ${l}` : l === LAPS ? "Finish" : l}</span>)}
          {!drawing && done && lap < c.guessUntil && <span className="mine small" style={{ left: `${X(LAPS)}%`, top: `${Y(tip[1])}%` }}>Your guess</span>}
          {/* The rival is the zero line: how far the hero is from it is how far behind */}
          <Car code={rival} className="here rival" style={{ left: `${X(lap)}%`, top: `${Y(0)}%` }} />
          <span className={now < 0 ? "read" : "read above"} style={{ left: `${X(lap)}%`, top: `${Y(0)}%` }}>{them}</span>
          <div className="grip" style={{ left: `${X(lap)}%`, top: `${Y(now)}%` }} onKeyDown={key}
            {...(drawing ? { role: "slider", tabIndex: 0, "aria-label": "Your guess. Left and right change the lap, up and down change the gap", "aria-valuemin": MOST, "aria-valuemax": LEAST, "aria-valuenow": +now.toFixed(1), "aria-valuetext": `Lap ${Math.round(lap)}, ${Math.abs(now).toFixed(1)} seconds ${now >= 0 ? "behind" : "ahead"}` } : {})}>
            <Car code={hero} className="here" style={{ transform: `rotate(${deg.toFixed(1)}deg)` }} />
          </div>
          <span className={now < 0 ? "read above" : "read"} style={{ left: `${X(lap)}%`, top: `${Y(now)}%`, "--tilt": Math.abs(Math.sin((deg * Math.PI) / 180)).toFixed(2) } as React.CSSProperties}>{drawing && !started ? `Drag ${me}` : me}</span>
        </div>
      </div></div>
    </section>
  );
}
