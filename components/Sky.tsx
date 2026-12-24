"use client";
import Image from "next/image";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { CAR_RATIO, useCarImage } from "./Car";
import { Film } from "./Film";
import { ScrollArrow, ScrollCue } from "./ScrollCue";
import { lineColour, teamStyle } from "@/lib/livery";
import { clamp, lerp, ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Point, type Way, camera, spread, strips, wayOf } from "@/lib/sky";
import { type Block, beat, fill } from "@/lib/story";
import { useMoving, useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Config = Extract<Block, { type: "sky" }>;
type Streak = { lap: number; m: number; strip: number; colour: string };
type Tag = { key: string; x: number; y: number; text: string; team?: string; steep?: boolean; clear?: number };

/** How far down the screen the middle of the action is: the words are under it. */
const SIGHT = 0.4;
const ease = (k: number) => k * k * (3 - 2 * k);
const wide = (text: string) => text.length * 8.2 + 22;

/** The warm light of a city street at night: a white overtake is drawn as a trail of it, as a long exposure would show a car's lamps. */
const LAMP = "#ffb648", LAMP_HEAD = "#fff1d0";
/** Overtakes as trails of light that end where the car went past: a faint tail, a bright head and a glow round it.
 *  White ones take the lamp colour, the others keep their own. Drawn again only when there is a new one. */
const Streaks = memo(function Streaks({ list, count, way, thick, long, road }: { list: Streak[]; count: number; way: Way; thick: number; long: number; road: number }) {
  // Where many overtakes share a corner the trails move closer and get thinner, so that they stay on the road
  const most = Math.max(1, ...list.map((s) => Math.abs(s.strip))), gap = clamp(road / 2 / most, thick * 0.75, thick * 1.9), line = Math.min(thick, gap * 0.62);
  return list.slice(0, count).map((s, i) => {
    const aside = s.strip * gap, from = s.m - long * 0.75, to = s.m + long * 0.25;
    const plain = s.colour === "#ffffff", tail = plain ? LAMP : s.colour, head = plain ? LAMP_HEAD : s.colour;
    return (
      <g key={i} strokeWidth={line} strokeLinecap="round" fill="none">
        <path d={way.line(lerp(from, to, 0.55), to, aside)} stroke={tail} strokeWidth={line * 3.4} opacity={0.16} />
        <path d={way.line(from, lerp(from, to, 0.4), aside)} stroke={tail} opacity={0.22} />
        <path d={way.line(lerp(from, to, 0.4), lerp(from, to, 0.75), aside)} stroke={tail} opacity={0.6} />
        <path d={way.line(lerp(from, to, 0.75), to, aside)} stroke={head} />
      </g>
    );
  });
});

/** A place on the track that follows `goal` along the road and does not jump to it: one scroll step can be half a lap,
 *  and the car has to be seen driving it. It arrives within half a second, and stands still for people who ask for less motion. */
function useGlide(goal: number, on: boolean) {
  const [at, setAt] = useState(goal), now = useRef(goal), want = useRef(goal), loop = useRef(0);
  want.current = goal;
  useEffect(() => {
    if (!on || loop.current || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (!on || !loop.current) { now.current = goal; setAt(goal); } return; }
    let last = performance.now(), speed = 0;
    const step = (t: number) => {
      // A spring that never overshoots: the car speeds up and slows down, it does not start at full speed
      const dt = Math.min((t - last) / 1000, 0.05), left = want.current - now.current, pull = 8;
      speed += (pull * pull * left - 2 * pull * speed) * dt;
      now.current = Math.abs(left) < 1 && Math.abs(speed) < 4 ? want.current : now.current + speed * dt;
      last = t; setAt(now.current);
      loop.current = now.current === want.current ? 0 : requestAnimationFrame(step);
    };
    loop.current = requestAnimationFrame(step);
  }, [goal, on]);
  useEffect(() => () => { cancelAnimationFrame(loop.current); loop.current = 0; }, []);
  return on ? at : goal;
}

/** One driver's place through a scene, as steps up to now: up is a place won. The road ahead stays empty. */
function Places({ steps, from, to, now, last, colour }: { steps: [number, number][]; from: number; to: number; now: number; last: number; colour: string }) {
  const W = 300, H = 76, x = (lap: number) => (clamp((lap - from) / (to - from)) * W).toFixed(1), y = (place: number) => (((place - 1) / (last - 1)) * H).toFixed(1);
  const seen = steps.filter(([lap]) => lap <= now), place = seen.at(-1)![1];
  const d = seen.map(([lap, at], i) => (i ? `H${x(lap)}V${y(at)}` : `M${x(lap)} ${y(at)}`)).join("") + `H${x(now)}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      <path className="rule" d={`M0 0H${W}M0 ${H}H${W}`} />
      <path d={d} stroke={colour} />
      <circle cx={x(now)} cy={y(place)} r="4" fill={colour} />
    </svg>
  );
}

/** The circuit from above, and what happened on it. The photograph and the marks move together, the names stay upright. */
export function Sky({ c, first, hint }: { c: Config; first?: boolean; hint?: boolean }) {
  const race = useRace();
  const { passes, behind, outline, driver, drivers, surname, hero, rival, startXY, gapAt } = race, sky = race.sky!;
  const [ref, p] = useProgress<HTMLElement>();
  const [stage, { w, h }] = useSize<HTMLDivElement>(1440, 900);
  const moving = useMoving(p);
  const image = useCarImage();
  const way = useMemo(() => wayOf(outline, sky.frame), [outline, sky.frame]);

  const run = c.len ? clamp((p - 0.04) / 0.86) : 1, from = c.from ?? 0, to = c.to ?? Infinity;
  const now = to === Infinity ? Infinity : lerp(from, to, run), small = w < 600;

  /** The overtakes this scene is about, in the order they happened. */
  const marks = useMemo(() => {
    const list = passes.filter((q) => q[0] <= to && (c.show === "first" ? q[5] === 1 : c.show === "climb" ? q[3] === hero : c.show === "overtakes"));
    const places = list.map((q) => way.near(q[1], q[2])), lane = strips(places, c.show === "first" ? 90 : 70, way.round);
    return list.map((q, i) => ({ lap: q[0], place: q[5], by: q[3], m: places[i], strip: lane[i], colour: c.show === "overtakes" || (c.show === "first" && q[3] !== hero) ? "#ffffff" : lineColour(driver(q[3]).team) }));
  }, [passes, way, c.show, to, hero, driver]);
  const count = marks.filter((m) => m.lap <= now).length;

  // Cars on the road at this moment: metres from the line, or their recorded place
  const gap = useMemo(() => {
    if (c.show !== "gap") return 0;
    const f = clamp(now - behind.from, 0, behind.metres.length - 1), i = Math.min(Math.floor(f), behind.metres.length - 2);
    return lerp(behind.metres[i], behind.metres[i + 1], f - i);
  }, [c.show, now, behind]);
  const team = driver(hero).team;

  const [near, far] = c.zoom ?? [1, 1], close = ease(c.show === "gap" ? run : clamp(run / 0.35)), zoom = lerp(near, far, close) * (small && far > 1 ? 1.25 : 1);
  const look: Point = c.show === "start" ? way.on(...startXY(hero, now)) : c.show === "gap" ? way.at(-gap / 2) : c.look ? way.on(...c.look) : [1140, 440];
  const view = camera({ w, h, zoom, look, sure: SIGHT });
  // The picture is laid out large enough for the closest view, so that it is sharp there
  const size = Math.min(Math.max(w / 1920, h / 1080, h > w * 1.1 ? h / 1920 : 0) * Math.max(near, far), 1.7), px = 1 / view.scale;

  const cars: { code: string; x: number; y: number; deg: number; long: number }[] = [];
  const put = (code: string, m: number, long: number, spot = way.at(m)) => cars.push({ code, x: spot[0], y: spot[1], deg: way.turn(m), long });
  if (c.show === "start") for (const { code } of [...drivers].sort((a, b) => +(a.code === hero) - +(b.code === hero))) { const at = startXY(code, now); put(code, way.near(...at), small ? 28 : 36, way.on(...at)); }
  if (c.show === "gap") { put(rival, 0, small ? 48 : 68); put(hero, -gap, small ? 48 : 68); }
  if (c.car) put(c.car.code, way.near(...c.car.at), small ? 56 : 84);
  // The climb. Within one lap the car drives to the place of each pass and reaches it at the moment it happened.
  // Over many laps that would whirl it round the circuit, so it drives a few calm laps for the whole scene,
  // and each dot appears as the car drives over its place, on the lap of the scene closest to when it happened
  const climb = c.place && c.show === "climb", panel = !!c.len && !first;
  const drive = useMemo(() => {
    if (!climb) return [];
    const list: [number, number][] = [[from, way.near(...startXY(hero, 0))]];
    for (const m of marks) { if (m.lap < from) continue; const before = list.at(-1)![1]; list.push([m.lap, m.m + Math.ceil((before - m.m) / way.round) * way.round]); }
    return list;
  }, [climb, from, way, startXY, hero, marks]);
  const long = to - from > 1, trip = way.round * Math.max(1, Math.round((c.len ?? 1) * 0.45));
  const due = useMemo(() => {
    if (!climb || !long) return [];
    const begin = drive[0][1];
    return marks.map((m) => {
      if (m.lap < from) return -Infinity;
      let at = m.m + way.round * Math.round((begin + clamp((m.lap - from) / (to - from)) * trip - m.m) / way.round);
      if (at < begin) at += way.round; else if (at > begin + trip) at -= way.round;
      return at;
    });
  }, [climb, long, drive, marks, from, to, trip, way]);
  let goal = 0;
  if (climb) {
    const i = Math.max(0, drive.findLastIndex(([l]) => l <= now)), [l0, m0] = drive[i], [l1, m1] = drive[i + 1] ?? drive[i];
    goal = long ? drive[0][1] + run * trip : lerp(m0, m1, l1 > l0 ? clamp((now - l0) / (l1 - l0)) : 1);
  }
  const driven = useGlide(goal, !!climb);
  if (climb) put(hero, driven, small ? 44 : 58);
  const dotted = (i: number) => (climb && long ? driven >= due[i] - 4 : marks[i].lap <= now), dots = marks.filter((_, i) => dotted(i)).length;

  const tags: Tag[] = [];
  for (const car of cars) if (car.code === hero || car.code === rival || c.car) {
    const [x, y] = view.put([car.x, car.y]), a = ((car.deg + view.lean) * Math.PI) / 180, steep = Math.abs(Math.sin(a)) > 0.6;
    // Beside the car, not on it
    const clear = car.long * (steep ? Math.abs(Math.cos(a)) / 2 + Math.abs(Math.sin(a)) / 5 : Math.abs(Math.sin(a)) / 2 + Math.abs(Math.cos(a)) / 5) + 6;
    tags.push({ key: car.code, x, y, text: c.car?.text ?? surname(car.code), team: car.code === hero ? team : undefined, steep, clear });
  }
  const shown = spread(tags.map((t) => ({ ...t, wide: wide(t.text) })), w, h * (view.tall ? 0.6 : 0.72), small ? 1 : 3);

  // The place: won on the road since the last lap end, or as it was at that lap end
  const done = now === Infinity ? 0 : Math.floor(now), won = marks.filter((m) => m.lap <= now && m.lap > done).at(-1), me = driver(hero);
  const place = won?.place ?? (done ? me.pos[done - 1] : me.grid);
  // Seconds behind the leader: whole seconds, and tenths once it is close
  const behindBy = now === Infinity ? null : gapAt(hero, Math.max(1, now)), secs = behindBy == null ? "" : behindBy < 3 ? behindBy.toFixed(1) : Math.round(behindBy);
  const lost = marks.filter((m) => m.lap <= now && m.by !== hero).length;
  const words = (text: string) => fill(text, { count: climb ? dots : count, lost, gap: Math.round(gap), secs });
  // The first screen opens on a film across the whole screen. Scrolling shrinks it to a small frame in the corner, and the circuit is under it
  const film = first ? c.film : undefined, k = film ? ease(clamp(p / 0.8)) : 0;
  const edge = small ? 16 : Math.max(24, w * 0.033), end = (small ? 0.44 : 0.26), size0 = lerp(1, end, k);
  const H = first ? "h1" : "h2", said = c.beats ? beat(c.beats, now) : c.text;
  const lap = c.show === "start" ? 1 : c.show === "gap" ? Math.floor(now) : Math.min(Math.floor(now) + 1, c.to ? Math.ceil(c.to) : race.LAPS);
  /** Every change of place in the scene: at each lap end, and wherever a car was passed in between. */
  const steps = useMemo(() => {
    if (!c.place) return [];
    const ends = me.pos.flatMap((at, i): [number, number][] => (at ? [[i + 1, at]] : []));
    return [[0, me.grid] as [number, number], ...ends, ...(climb ? marks : []).map((m): [number, number] => [m.lap, m.place])].filter(([l]) => l <= Math.ceil(to)).sort((a, b) => a[0] - b[0]);
  }, [c.place, climb, me, marks, to]);

  return (
    <section className={c.len || film ? "scene" : undefined} ref={ref} style={c.len || film ? ({ "--len": c.len ?? 2 } as React.CSSProperties) : undefined}>
      <div className={first ? (c.show ? "still first sky busy" : "still first sky") : panel ? "still sky panelled" : "still sky"} ref={stage}>
        <div className="sky-world" style={{ width: 1920 * size, height: 1080 * size, transform: view.move(size) }}>
          {sky.pic.halves
            ? ["l", "r"].map((side, j) => (
              <div key={side} className="half" style={{ left: `${j * 50}%` }}>
                <Image src={sky.pic.src.replace(/\.jpg$/, `-${side}.jpg`)} alt={j ? "" : sky.pic.alt} fill sizes="(max-aspect-ratio: 1/1) 110vh, 75vw" preload={first} />
              </div>
            ))
            : <Image src={sky.pic.src} alt={sky.pic.alt} fill sizes="(max-aspect-ratio: 1/1) 220vh, 150vw" preload={first} />}
          <svg viewBox="0 0 1920 1080" aria-hidden>
            {(c.show === "overtakes" || c.show === "first") && <Streaks list={marks} count={count} way={way} thick={c.show === "first" ? 4.5 : 1.7} long={c.show === "first" ? 180 : 130} road={c.show === "first" ? 40 : 14} />}
            {c.show === "climb" && marks.map((m, i) => { if (!dotted(i)) return null; const [x, y] = way.at(m.m), k = Math.max(px, 0.6); return <circle key={i} className="sky-pass" cx={x} cy={y} r={4.5 * k} strokeWidth={1.5 * k} fill={m.colour} />; })}
            {c.show === "gap" && <path d={way.line(-gap, 0)} fill="none" stroke={lineColour(team)} strokeWidth={7 * px} />}
            {!c.show && c.points?.map((q) => { const [x, y] = way.at(way.near(...q.at)); return <circle key={q.text} className="sky-dot" cx={x} cy={y} r={6 * px} strokeWidth={3 * px} style={{ opacity: now >= (q.from ?? 0) ? 1 : 0 }} />; })}
            {cars.map((car) => <image key={car.code} href={image(car.code)} width={car.long * px} height={(car.long * px) / CAR_RATIO} transform={`translate(${car.x.toFixed(2)} ${car.y.toFixed(2)}) rotate(${car.deg.toFixed(1)}) translate(${((-car.long * px) / 2).toFixed(2)} ${((-car.long * px) / CAR_RATIO / 2).toFixed(2)})`} />)}
          </svg>
        </div>
        {shown.map((t) => <span key={t.key} className={t.team ? "flag team num" : "flag num"} style={{ ...(t.team ? teamStyle(t.team) : {}), opacity: film ? k : undefined, transform: `translate(${(t.left + t.wide / 2).toFixed(1)}px, ${t.top.toFixed(1)}px) translateX(-50%)` }}>{t.text}</span>)}
        {c.points?.map((q) => {
          const [x, y] = view.put(way.at(way.near(...q.at))), side = q.side ?? "up", half = wide(q.text) / 2;
          const [dx, dy] = { up: [0, -44], down: [0, 16], left: [-half - 18, -14], right: [half + 18, -14] }[side];
          return <span key={q.text} className={q.mine ? "flag team num" : "flag num"} style={{ ...(q.mine ? teamStyle(team) : {}), opacity: now >= (q.from ?? 0) ? 1 : 0, transform: `translate(${clamp(x + dx, half + 8, w - half - 8).toFixed(1)}px, ${(y + dy).toFixed(1)}px) translateX(-50%)` }}>{q.text}</span>;
        })}
        {film && (
          <div className="sky-film" style={{ "--focus": film.focus, "--keys": clamp(1 - k * 4), borderRadius: 8 * k / size0, transform: `translate(${((w - edge - w * end) * k).toFixed(1)}px, ${((small ? 64 : 76) * k).toFixed(1)}px) scale(${size0.toFixed(4)})` } as React.CSSProperties}>
            <Image src={film.src} alt={film.alt} fill sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" style={{ objectPosition: film.focus }} preload />
            {film.film && <Film name={film.film} lead silent />}
            <i style={{ opacity: 1 - k }} />
          </div>
        )}
        {panel ? (
          <div className="copy"><div className="wrap">
            <div className="sky-panel">
              <div className="sky-panel-lap num">Lap {lap} of {race.LAPS}</div>
              {c.place && <div className="sky-panel-main">
                <div className="place-big num" style={{ borderColor: lineColour(team) }}>{ordinal(place ?? me.grid)}</div>
                <Places steps={steps} from={long ? 0 : from} to={long ? race.LAPS : to} now={now} last={drivers.length} colour={lineColour(team)} />
                <div className="sky-panel-ends num" aria-hidden><span>1st</span><span>{ordinal(drivers.length)}</span></div>
              </div>}
              {c.show === "first" && <div className="sky-panel-main"><div className="place-big num" style={{ borderColor: lineColour(team) }}>{lost}</div></div>}
              <H className="card-title num">{words(c.title)}</H>
              {said && <p>{words(said)}</p>}
            </div>
          </div></div>
        ) : (
        <div className="copy"><div className="wrap">
          <div>
            <H className={first ? "display num" : "sub num"} style={{ "--letters": c.title.length } as React.CSSProperties}>{words(c.title)}</H>
          </div>
          {said && <p>{words(said)}</p>}
        </div></div>
        )}
        {first && <ScrollCue />}
        {hint && <div className={moving || p > 0.97 ? "cue hint" : "cue hint on"} aria-hidden>Keep scrolling<ScrollArrow /></div>}
      </div>
    </section>
  );
}
