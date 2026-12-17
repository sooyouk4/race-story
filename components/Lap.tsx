"use client";
import Image from "next/image";
import { useMemo } from "react";
import { CAR_RATIO, Car, useCarImage } from "./Car";
import { type LapData, clamp, lerp } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Block, type Frame, fill, onFrame } from "@/lib/story";
import { useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Config = Extract<Block, { type: "lap" }>;
/** Scroll between FROM and TO drives one lap. What is left at the end holds the result on screen. */
const FROM = 0.04, TO = 0.88;
const at = (list: number[], f: number) => { const i = Math.min(Math.floor(f), list.length - 2); return lerp(list[i], list[i + 1], f - i); };
const name = (n: string) => (n.includes(" ") ? `Corners ${n}` : `Corner ${n}`);

/** Everything about the lap that does not change while scrolling: the chart scale, the clock, the line on the photograph. */
function shape(lap: LapData, hero: string, frame: Frame, low: number, high: number) {
  const { gain, step, length, corners, path: line } = lap;
  const X = (i: number) => (Math.min(i * step, length) / length) * 100;
  const Y = (s: number) => ((high - s) / (high - low)) * 100;
  /** Seconds into the lap at every step, so that scrolling slows down where the cars do. */
  const speed = lap.traces[hero].speed;
  const clock = speed.reduce<number[]>((t, v, i) => [...t, i ? t[i - 1] + (step * 3.6 * 2) / (v + speed[i - 1]) : 0], []);
  const total = clock.at(-1)!;
  /** Scroll to place on the lap, and back. */
  const placeAt = (k: number) => { const t = k * total, i = clamp(clock.findIndex((c) => c >= t), 1, clock.length - 1); return i - 1 + (t - clock[i - 1]) / (clock[i] - clock[i - 1]); };
  const scrollFor = (f: number) => lerp(FROM, TO, at(clock, clamp(f, 0, clock.length - 1)) / total);
  const map = onFrame(frame);
  const spots = Array.from({ length: line.length / 2 }, (_, i) => map(line[2 * i], line[2 * i + 1]));
  const draw = (a: number, b: number) => spots.slice(a, b + 1).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return { X, Y, placeAt, scrollFor, spots, around: draw(0, spots.length - 1) + "Z", bends: corners.map((c) => draw(c.from / step, c.to / step)) };
}

const Bar = ({ value, label }: { value: number; label: string }) => (
  <span className="bar" role="img" aria-label={`${label} ${Math.round(value)} percent`}><i style={{ transform: `scaleX(${(value / 100).toFixed(3)})` }} /></span>
);

export function Lap(c: Config) {
  const { lap: data, surname, hero, rival } = useRace();
  const lap = data!;
  const { gain, step, length, corners } = lap;
  const last = gain.length - 1;
  const { X, Y, placeAt, scrollFor, spots, around, bends } = useMemo(() => shape(lap, hero, c.frame, c.low, c.high), [lap, hero, c]);
  const image = useCarImage();
  const [me, them] = [surname(hero), surname(rival)];

  /** What to say `m` metres into the lap, with `i` the next corner to come (or the one the car is in). */
  function words(m: number, i: number) {
    if (m >= length - step) return c.end;
    const bend = corners[i];
    if (!bend || m < bend.from) {
      if (i === 0) return c.first;
      const won = gain[bend ? bend.from / step : last] - gain[corners[i - 1].to / step];
      return won < -0.01 ? c.lost : c.even;
    }
    return fill(c.corner, { corner: name(bend.name), gain: bend.gain.toFixed(2) });
  }

  const [ref, p] = useProgress<HTMLElement>();
  const [frame, { w }] = useSize<HTMLDivElement>(740, 416);
  const f = placeAt(clamp((p - FROM) / (TO - FROM))), m = Math.min(f * step, length), over = p >= TO;
  const g = over ? gain[last] : at(gain, f), x = over ? 100 : X(f);
  const next = corners.findIndex((b) => m < b.to), here = next < 0 ? corners.length : next;
  const now = (who: string) => ({ speed: at(lap.traces[who].speed, f), gas: at(lap.traces[who].throttle, f), brake: at(lap.traces[who].brake, f) >= 50 ? 100 : 0 });
  const a = now(hero), r = now(rival);

  const n = spots.length, [ax, ay] = spots[(Math.round(f) - 3 + n) % n], [bx, by] = spots[(Math.round(f) + 3) % n];
  const i = Math.min(Math.floor(f), n - 1), [sx, sy] = spots[i], [ex, ey] = spots[(i + 1) % n];
  const deg = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI, size = (76 * 1920) / Math.max(w, 1); // the photograph is hidden on phones

  const go = (to: number) => {
    const el = ref.current!, top = window.scrollY + el.getBoundingClientRect().top;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top + to * (el.offsetHeight - window.innerHeight), behavior: still ? "instant" : "smooth" });
  };
  const shown = [...gain.slice(0, Math.floor(f) + 1).map((s, j) => [X(j), s]), [x, g]];

  return (
    <section className="scene" ref={ref} style={{ "--len": 6 } as React.CSSProperties}>
      <div className="stage"><div className="wrap lap">
        <div className="left">
          <div>
            <div className="label num quiet">{fill(c.label, { from: lap.laps[0], to: lap.laps[1] })}</div>
            <h3 className="heading">{c.title}</h3>
            <p>{words(over ? length : m, here)}</p>
          </div>
          <div className="dash num">
            <span /><b>{me}</b><b>{them}</b>
            <span>Speed</span><strong>{Math.round(a.speed)} <small>km/h</small></strong><strong>{Math.round(r.speed)} <small>km/h</small></strong>
            <span>Accelerator</span><Bar value={a.gas} label={`${me}, accelerator`} /><Bar value={r.gas} label={`${them}, accelerator`} />
            <span>Brake</span><Bar value={a.brake} label={`${me}, brake`} /><Bar value={r.brake} label={`${them}, brake`} />
          </div>
        </div>
        <div className="where"><div className="photo" ref={frame}>
          <Image src={c.pic.src} alt={c.pic.alt} fill sizes="(max-width: 767px) 1px, 60vw" />
          <svg viewBox="0 0 1920 1080" aria-hidden>
            <path d={around} className="road" />
            {bends.map((d, j) => m >= corners[j].from && <path key={corners[j].name} d={d} />)}
            <image href={image(hero)} x={-size / 2} y={-size / CAR_RATIO / 2} width={size} height={size / CAR_RATIO}
              transform={`translate(${lerp(sx, ex, f - i).toFixed(1)} ${lerp(sy, ey, f - i).toFixed(1)}) rotate(${deg.toFixed(1)})`} />
          </svg>
        </div></div>
        <div className="plot">
          <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={c.chart}>
            {corners.map((b) => <rect key={b.name} x={(b.from / length) * 100} width={((b.to - b.from) / length) * 100} y={0} height={100} />)}
            <path d={`M0 ${Y(0)}H100`} stroke="var(--slate)" />
            <path d={shown.map(([px, s], j) => `${j ? "L" : "M"}${px.toFixed(2)} ${Y(s).toFixed(2)}`).join("")} stroke="var(--white)" strokeWidth={2} />
          </svg>
          <span className="what small">Time {me} gains on {them}</span>
          <span className="y small num" style={{ top: `${Y(0)}%` }}>0 s</span>
          <span className="y small num" style={{ top: `${Y(c.mark)}%` }}>{c.mark} s</span>
          {corners.map((b, j) => (
            <button key={b.name} className="turn small num" style={{ left: `${((b.from + b.to) / 2 / length) * 100}%` }} aria-label={`Go to ${name(b.name).toLowerCase()}`} onClick={() => go(scrollFor((b.from + b.to) / 2 / step))}>
              <span className="long">{j ? b.name : name(b.name)}</span><span className="short" aria-hidden>{b.name.split(" ")[0]}</span>
            </button>
          ))}
          <div className="tip" style={{ left: `${x}%`, top: `${Y(g)}%` }}>
            <Car code={hero} />
            <span className="num">{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)} s</span>
          </div>
        </div>
      </div></div>
    </section>
  );
}
