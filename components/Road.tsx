"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CAR_RATIO, Car, NameTag } from "./Car";
import { type Guess, setGuess, useGuess } from "@/lib/guess";
import { clamp, lerp, ordinal, type Race } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Block, beat } from "@/lib/story";
import { ScrollArrow } from "./ScrollCue";
import { useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Config = Extract<Block, { type: "road" }>;
/** Where every car is at one moment: how far ahead of the story's driver, in metres or seconds, and its side of the road. */
type View = { lap: number; /** Laps driven, with the part of the one being driven. */ done: number; place: number; /** The car the gap is measured to. */ to: string; behind: number; moving: number; cars: { code: string; ahead: number; lane: number }[] };

/** Where the story's driver sits across the screen, and where the road is down the picture (design/shots/make_road.py). */
const HERE = 0.36;

/** A car's side of the road at a point in the race: always the same, or moving over between two laps. */
const sideAt = (side: number | [number, number][] = 0, laps: number) => {
  if (typeof side === "number") return side;
  const i = side.findIndex(([lap]) => lap > laps);
  if (i < 1) return i ? side[side.length - 1][1] : side[0][1];
  const [a, b] = [side[i - 1], side[i]];
  return lerp(a[1], b[1], (laps - a[0]) / (b[0] - a[0]));
};

/** The first two laps from the recorded positions: metres each car has driven past the start line, twice a second.
 *  A car that starts from the pit lane stands beside the track, ahead of the grid. It joins (`from`, in samples) once the story's driver has gone by. */
function driven({ drivers, outline, startXY, START_LENGTH, hero }: Race & { hero: string }) {
  const n = outline.length, along = [0];
  for (let i = 1; i <= n; i++) along.push(along[i - 1] + Math.hypot(outline[i % n][0] - outline[i - 1][0], outline[i % n][1] - outline[i - 1][1]));
  const round = along[n], steps = Math.round(START_LENGTH * 2);
  const aside = new Set<string>();
  const way = Object.fromEntries(drivers.map(({ code }) => {
    let near = -1, total = 0, last = 0;
    const list = Array.from({ length: steps + 1 }, (_, s) => {
      const [x, y] = startXY(code, s / 2);
      // After the first sample, only the track just around the car counts, so that it cannot jump to another part passing close by
      let best = Infinity, at = 0, seg = near;
      for (let d = near < 0 ? 0 : -6; d < (near < 0 ? n : 14); d++) {
        const i = (Math.max(near, 0) + d + n) % n, [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % n];
        const l = along[i + 1] - along[i] || 1, k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l));
        const off = Math.hypot(lerp(ax, bx, k) - x, lerp(ay, by, k) - y);
        if (off < best) { best = off; at = along[i] + k * l; seg = i; }
      }
      near = seg;
      if (s === 0 && best > 10) aside.add(code);
      if (s === 0) total = at > round / 2 ? at - round : at; // the grid is just before the line
      else { const step = at - last; total += step < -round / 2 ? step + round : step > round / 2 ? step - round : step; }
      last = at;
      return total;
    });
    return [code, list];
  }));
  const from = Object.fromEntries([...aside].map((c) => [c, way[c].findIndex((m, i) => m < way[hero][i])]));
  return { way, from };
}

/** A side of the road for each of the other cars, so that those near the story's driver cover each other as little as possible. */
function sides(way: Record<string, number[]>, hero: string, grid: Record<string, number>) {
  const codes = Object.keys(way).filter((c) => c !== hero).sort((a, b) => grid[a] - grid[b]);
  const clash = (a: string, b: string) => way[a].reduce((sum, v, i) => sum + (Math.abs(v - way[hero][i]) < 90 && Math.abs(v - way[b][i]) < 16 ? 1 : 0), 0);
  const side: Record<string, number> = {};
  for (const c of codes) {
    const cost = (s: number) => Object.keys(side).reduce((sum, o) => sum + (side[o] === s ? clash(c, o) : 0), 0);
    const own = grid[c] % 2 ? -1 : 1;
    side[c] = cost(own) <= cost(-own) ? own : -own;
  }
  return side;
}

/** Laps done after `t` seconds, with the part of the lap being driven: 0.5 is halfway round the first one. */
const lapsDriven = (t: number, end: number[]) => {
  const done = end.filter((e) => e <= t).length, from = end[done - 1] ?? 0;
  return done + (t - from) / (end[done] - from);
};

/** True while the reader is scrolling through the scene, and for a moment after. */
function useMoving(p: number) {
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

export function Road(c: Config) {
  const race = useRace();
  const { drivers, driver, surname, hero, rival, also, orderAt, insideAt, LAPS, START_LENGTH } = race;
  const [ref, p] = useProgress<HTMLElement>();
  const [stage, { w, h }] = useSize<HTMLDivElement>(1440, 840);
  const moving = useMoving(p);
  const guess = useGuess();
  const start = c.scene === "start";
  const first = useMemo(() => (start ? driven(race) : null), [start, race]);
  const way = first?.way;
  const lanes = useMemo(() => (way ? sides(way, hero, Object.fromEntries(drivers.map((d) => [d.code, d.grid]))) : c.lanes ?? {}), [way, hero, drivers, c.lanes]);

  // The first part of a scene with a question waits for the answer; the laps run after it
  const run = clamp((p - (c.ask ? 0.12 : 0)) / (c.ask ? 0.84 : 0.94));
  const here = c.here ?? HERE;
  const len = w < 600 ? 86 : w < 1000 ? 130 : 168;

  const view: View = useMemo(() => {
    if (first) {
      const { way, from } = first;
      const t = START_LENGTH * run ** 1.5, f = t * 2, i = Math.min(Math.floor(f), way[hero].length - 2);
      const at = (code: string) => lerp(way[code][i], way[code][i + 1], f - i), me = at(hero), off = clamp((t - 2) / 8);
      const end = driver(hero).end, laps = end.filter((e) => e <= t + 0.5).length;
      const cars = drivers.filter((d) => i >= (from[d.code] ?? 0)).map((d) => ({ code: d.code, ahead: at(d.code) - me, lane: lerp(d.grid % 2 ? -0.62 : 0.62, d.code === hero ? 0 : sideAt(lanes[d.code], 0), off) }));
      return { lap: Math.min(laps + 1, 2), done: laps, place: laps && !c.live ? driver(hero).pos[laps - 1]! : 1 + cars.filter((o) => o.ahead > 0).length, to: rival, behind: 0, moving: clamp((t - 0.5) / 4), cars };
    }
    const laps = lerp(c.from, c.to, run), order = c.inside ? insideAt(laps) : orderAt(laps), i = order.findIndex((r) => r.code === hero), me = order[i].gap;
    const cars = order.map((r) => ({ code: r.code, ahead: me - r.gap, lane: sideAt(lanes[r.code], laps) }));
    const to = c.show === "nearest" ? order[i ? 0 : 1].code : rival;
    return { lap: c.inside ? Math.min(Math.floor(laps) + 1, LAPS) : Math.round(laps), done: laps, place: i + 1, to, behind: me - order.find((r) => r.code === to)!.gap, moving: 1, cars };
  }, [first, run, START_LENGTH, hero, rival, drivers, driver, lanes, c.from, c.to, c.show, c.inside, c.live, orderAt, insideAt, LAPS]);

  /** Seconds or metres ahead to pixels. A bend under 1 brings far cars closer, so the rival is in sight all the way. */
  const X = (ahead: number) => w * here + Math.sign(ahead) * w * Math.max(w < 600 ? 0.5 : 0.56, here) * (Math.abs(ahead) / c.span) ** (c.bend ?? 1);
  const cars = view.cars.map((car) => ({ ...car, x: X(car.ahead) })).filter((car) => car.x > -len && car.x < w + len);
  // The road is 28% of the picture's height: three cars fit across it
  const lane = Math.min(h * 0.283 * 0.31, len * 0.56);
  const spread = start ? cars : cars.map((car) => {
    const close = Math.max(0, ...cars.filter((o) => o !== car).map((o) => clamp((1.5 - Math.abs(o.x - car.x) / len) / 0.45)));
    return { ...car, lane: car.lane * close };
  });

  const tile = (h * 1600) / 600; // the width of one road picture
  const asking = !!c.ask && p < 0.12;
  // The others are named only while there is room: clear of the story's driver, of the names already shown, and of any car
  const tall = len / CAR_RATIO;
  const box = ({ code, x, lane: side }: (typeof spread)[number]) => {
    const half = surname(code).length * 4 + 10, y = side * lane;
    return side > 0.2 ? [x - half, x + half, y + tall / 2 + 2, y + tall / 2 + 30] : [x - half, x + half, y - tall / 2 - 30, y - tall / 2 - 2];
  };
  const meet = (a: number[], b: number[]) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
  const named = new Set([hero, view.to]);
  const taken = spread.filter((car) => named.has(car.code)).map(box);
  for (const car of spread) {
    if (named.has(car.code) || !also.includes(car.code) || Math.abs(car.x - w * here) <= len * 1.3) continue;
    const tag = box(car);
    if (taken.some((t) => meet(tag, t)) || spread.some((o) => o !== car && meet(tag, [o.x - len / 2, o.x + len / 2, o.lane * lane - tall / 2 + 2, o.lane * lane + tall / 2 - 2]))) continue;
    named.add(car.code);
    taken.push(tag);
  }
  const big = c.show === "nearest" && Math.abs(view.behind) < 0.05 ? "Side by side" : c.show !== "place" ? `${Math.abs(view.behind).toFixed(1)} seconds ${view.behind < 0 ? "ahead" : "behind"}` : ordinal(view.place);
  const said = beat(c.beats, start ? lapsDriven(START_LENGTH * run ** 1.5 + 0.5, driver(hero).end) : c.inside ? view.done : view.lap);
  return (
    <section className="scene" ref={ref} style={{ "--len": c.len } as React.CSSProperties}>
      <div className="stage road"><div className="road-view" ref={stage} data-land={c.land}>
        {/* The road runs only as far as the reader scrolls. While it runs it is blurred, and it is sharp once it stops */}
        <div className="road-strip" style={{ transform: `translate3d(${(-(((p * (c.len - 1) * h * 2.4) / tile) % 1) * tile).toFixed(1)}px, 0, 0)` }}>
          <i /><i className="fast" style={{ opacity: moving ? view.moving : 0 }} />
        </div>
        {spread.map(({ code, x, lane: side }) => (
          <div key={code} className={code === hero ? "road-car mine" : "road-car"} style={{ width: len, height: len / CAR_RATIO, transform: `translate3d(${(x - len / 2).toFixed(1)}px, ${(side * lane - len / CAR_RATIO / 2).toFixed(1)}px, 0)`, zIndex: code === hero ? 3 : code === view.to ? 2 : 1 }} aria-hidden>
            <Car code={code} />
            {named.has(code) && <NameTag code={code} main={code === hero} data-side={side > 0.2 ? "down" : "up"} />}
          </div>
        ))}
        <div className="wrap road-copy">
          <div className="label num">Lap {view.lap}{c.show !== "place" && !asking && `, gap to ${surname(view.to)}`}</div>
          <h2 className="display num">{asking ? c.ask!.title : big}</h2>
          <p>{asking ? c.ask!.text : said}</p>
          {c.verdict && guess && (c.inside ? view.done : view.lap) >= c.verdict.at && <p className="verdict">{c.verdict[guess]}</p>}
          {asking && <div className="road-acts">
            {(["yes", "no"] as Guess[]).map((g) => <button key={g} className="btn" aria-pressed={guess === g} onClick={() => setGuess(g)}>{c.ask![g]}</button>)}
          </div>}
        </div>
        <div className={moving || p > 0.97 ? "cue hint" : "cue hint on"} aria-hidden>{p < 0.02 ? "Scroll to drive" : "Keep scrolling"}<ScrollArrow /></div>
      </div></div>
    </section>
  );
}
