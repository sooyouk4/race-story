"use client";
import { isPale, lineColour, teamStyle } from "@/lib/livery";
import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Car, useCarImage } from "./Car";
import { Guess } from "./Guess";
import { type Moment, momentsOf } from "@/lib/moments";
import { clamp, lerp, ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Gap, type Replay as Data, loadReplay } from "@/lib/replay";
import { type Frame, type Pic, onFrame } from "@/lib/story";
import { useSize } from "@/lib/useSize";

const SPEEDS = [1, 5, 20];
const STATE = { sc: "Safety car: everyone drives slowly", vsc: "Everyone must slow down", red: "The race is stopped", restart: "The cars line up to start again" };
/** How close the close-up is, in pixels per metre, and how long a car is drawn in each view. */
const CLOSE = 2.4, CAR = { far: 24, near: 46 }, MINE = { far: 44, near: 58 };
/** Seconds shown before a moment. */
const LEAD = 6;
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const say = (g: Gap) => (g == null ? "–" : "laps" in g ? `${g.laps} ${g.laps > 1 ? "laps" : "lap"}` : `${g.s.toFixed(1)} s`);

/** First the guess, then the race. The recording loads while the reader is guessing. An address that names a driver goes straight to the race. */
export function Replay({ slug, pic, frame, form }: { slug: string; pic?: Pic; frame: Frame; form: Record<string, (number | null)[]> }) {
  const { drivers, hero, meta } = useRace();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  /** Whose finish to ask about, or who to watch. Null until the address has been read. */
  const [scene, setScene] = useState<{ ask: string } | { watch: string; play: boolean } | null>(null);

  useEffect(() => {
    const who = new URLSearchParams(location.search).get("driver")?.toUpperCase();
    // Someone whose race says something: not the first three, whom the page of the race names, and not someone who stayed where they began
    const far = drivers.filter((d) => d.finish && d.finish > 3 && d.code !== hero && Math.abs(d.finish - d.grid) > 2);
    setScene(who && drivers.some((d) => d.code === who) ? { watch: who, play: false } : { ask: (far[+meta.date.replace(/\D/g, "") % far.length] ?? drivers[1]).code });
    loadReplay(`/races/${slug}/replay.bin`).then(setData, () => setFailed(true));
  }, [slug, drivers, hero, meta.date]);

  if (!scene) return <main className="replay waiting"><h1>{meta.circuit} {meta.year}</h1><p>Loading every lap of the race</p></main>;
  if ("ask" in scene) return <Guess first={scene.ask} form={form} watch={(code) => {
    setScene({ watch: code, play: true });
    history.replaceState(null, "", `?driver=${code}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  }} />;
  return <Player data={data} failed={failed} first={scene.watch} play={scene.play} pic={pic} frame={frame} />;
}

/** The whole race from above. Time runs outside React: the cars, the camera and the playhead are moved on every frame,
 *  and the numbers around them are redrawn five times a second. */
function Player({ data, failed, first, play, pic, frame }: { data: Data | null; failed: boolean; first: string; play: boolean; pic?: Pic; frame: Frame }) {
  const race = useRace();
  const { drivers, surname, driver, outline, tyreOn, LAPS, meta } = race;
  const image = useCarImage();
  const [me, setMe] = useState(first);
  const [playing, setPlaying] = useState(play);
  const [speed, setSpeed] = useState(5);
  const [close, setClose] = useState(false);
  const [now, setNow] = useState(0);
  const [side, setSide] = useState<"order" | "moments">("moments");
  const [view, size] = useSize<HTMLDivElement>(980, 540);
  const photo = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null), done = useRef<SVGRectElement>(null);
  const cars = useRef<Record<string, HTMLImageElement | null>>({}), names = useRef<(HTMLSpanElement | null)[]>([]);
  /** Which side of its car the followed driver's name is on: -1 above, 1 under. */
  const tagSide = useRef(-1);
  // What the frame loop reads. `zoom` runs 0 to 1, `slip` is how far the camera still lags behind the car it follows
  const live = useRef({ p: 0, zoom: 0, slip: [0, 0], at: [0, 0], raf: 0, last: 0, told: 0 });

  const map = useMemo(() => onFrame(frame), [frame]);
  const unit = 1920 / frame.width; // picture units in a metre
  const box = useMemo(() => {
    const q = outline.map(([x, y]) => map(x, y)), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }, [outline, map]);
  const places = useMemo(() => data?.places(me) ?? [], [data, me]);
  const moments = useMemo(() => (data ? momentsOf(race, data, me) : []), [race, data, me]);

  const draw = useCallback(() => {
    if (!data || !photo.current) return;
    const s = live.current, { p } = s, { w, h } = size;
    const fit = (gap: number) => Math.min((w - gap) / box.w, (h - gap) / box.h);
    // A drawn circuit leaves room for the lap: beside it on a wide screen, above it on a phone
    const right = pic ? 0 : w < 700 ? 0 : 240, top = pic ? 0 : w < 700 ? 72 : -44; // and, on a wide screen, for the sentence under it
    // Wide enough for the picture to fill the map when the track still fits, else the whole track
    const far = pic ? Math.min(Math.max(fit(64), w / 1920, h / 1080), fit(10)) : Math.min((w - right - 64) / box.w, (h - Math.abs(top) - 64) / box.h), near = CLOSE / unit;
    const small = clamp(w / 900, 0.6, 1); // far out, cars shrink with the map
    const ease = s.zoom * s.zoom * (3 - 2 * s.zoom), k = far * (near / far) ** ease;
    const mine = map(...data.xy(me, p));
    // Far out the whole track sits in the middle; close up the camera stays on the car, without leaving the picture
    const aim = [0, 1].map((i) => {
      const full = [w, h][i] / k, side = [1920, 1080][i];
      const centre = lerp([box.x + box.w / 2, box.y + box.h / 2][i], mine[i] + s.slip[i], ease);
      if (!pic) return centre + ((1 - ease) * [right, -top][i]) / 2 / k;
      // Taller than the picture, as on a phone: the picture sits at the bottom, under the lap
      return full >= side ? (i ? side - full / 2 : side / 2) : clamp(centre, full / 2, side - full / 2);
    });
    s.at = aim;
    const screen = ([x, y]: [number, number]): [number, number] => [(x - aim[0]) * k + w / 2, (y - aim[1]) * k + h / 2];
    photo.current.style.transform = `translate(${w / 2 - aim[0] * k}px, ${h / 2 - aim[1] * k}px) scale(${k})`;
    photo.current.style.setProperty("--px", String(1 / k));
    const order = data.orderAt(p), i = order.indexOf(me);
    for (const { code } of drivers) {
      const el = cars.current[code];
      if (!el) continue;
      const own = code === me, gone = data.isOut(code, p - 6);
      const [x, y] = screen(map(...data.xy(code, p)));
      const [hx, hy] = data.heading(code, p), [ox, oy] = map(0, 0), [dx, dy] = map(hx, hy);
      const len = lerp((own ? MINE.far : CAR.far) * small, own ? MINE.near : CAR.near, ease);
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${Math.atan2(dy - oy, dx - ox)}rad) scale(${len / 64})`;
      el.style.opacity = gone ? "0" : "1";
      el.style.zIndex = own ? "2" : "1";
    }
    // The followed driver is named in both views, the cars either side of them only up close
    const put = (n: number, code: string | undefined, dy: number, show: boolean) => {
      const el = names.current[n];
      if (!el) return [0, 0];
      const [x, y] = code ? screen(map(...data.xy(code, p))) : [0, 0];
      el.textContent = code ? surname(code) : "";
      el.style.transform = `translate(${clamp(x, 40, w - 40)}px, ${y + dy}px) translate(-50%, -50%)`;
      el.style.opacity = show && code && !data.isOut(code, p) ? "1" : "0";
      return [x, y];
    };
    // Above the car, or under it when that would run into the lap at the top
    const high = mine[1] * k - aim[1] * k + h / 2 - 48 < (w < 700 ? 92 : 0);
    // Two cars close together get their names on opposite sides, so that neither name covers the other car.
    // The side only changes once one car is clearly above the other, or the names would jump about in a pass
    const [sx, sy] = screen(map(...data.xy(me, p))), front = order[i - 1], next = order[i + 1];
    const [ax, ay] = front ? screen(map(...data.xy(front, p))) : [0, 0], [bx, by] = next ? screen(map(...data.xy(next, p))) : [0, 0];
    const close = (x: number, y: number) => ease > 0.9 && Math.hypot(x - sx, y - sy) < 120;
    const rival = front && close(ax, ay) ? ay : next && close(bx, by) ? by : null;
    if (rival == null) tagSide.current = -1; else if (Math.abs(rival - sy) > 14) tagSide.current = rival < sy ? 1 : -1;
    const mineSide = high ? 1 : tagSide.current;
    const up = put(0, me, lerp(28, 38, ease) * mineSide, true);
    const ahead = put(1, front, front && close(ax, ay) ? -38 * mineSide : 38, ease > 0.9);
    put(2, next, next && close(bx, by) ? -38 * mineSide : 38, ease > 0.9 && (i === 0 || Math.hypot(bx - ahead[0], by - ahead[1]) > 96) && Math.hypot(bx - up[0], by - up[1]) > 8);
    const share = p / data.end;
    const place = places.filter(([t]) => t <= p).at(-1)?.[1] ?? 1;
    if (head.current) { head.current.style.left = `${share * 100}%`; head.current.style.setProperty("--y", String((place - 1) / (drivers.length - 1))); }
    done.current?.setAttribute("width", String(share));
  }, [data, size, box, unit, map, me, drivers, surname, places, pic]);

  // The frame loop runs while the race plays or the camera is still moving, and stops otherwise
  useEffect(() => {
    if (!data) return;
    const s = live.current, quick = still();
    s.last = 0;
    const step = (t: number) => {
      const dt = s.last ? Math.min((t - s.last) / 1000, 0.1) : 0; s.last = t;
      const goal = close ? 1 : 0;
      s.zoom = quick ? goal : s.zoom + clamp(goal - s.zoom, -dt / 0.7, dt / 0.7);
      const fade = quick ? 0 : Math.exp(-dt * 6);
      s.slip = s.slip.map((v) => (Math.abs(v * fade) < 0.5 ? 0 : v * fade));
      if (playing) {
        s.p = Math.min(s.p + dt * speed, data.end);
        if (t - s.told > 200) { s.told = t; setNow(s.p); }
        if (s.p >= data.end) { setNow(s.p); setPlaying(false); }
      }
      draw();
      s.raf = playing || s.zoom !== goal || s.slip[0] || s.slip[1] ? requestAnimationFrame(step) : 0;
    };
    s.raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(s.raf);
  }, [data, draw, playing, speed, close]);

  const seek = useCallback((p: number) => { live.current.p = p; setNow(p); draw(); }, [draw]);
  const follow = useCallback((code: string) => {
    if (!data || code === me) return;
    const s = live.current, to = map(...data.xy(code, s.p));
    if (close) s.slip = [s.at[0] - to[0], s.at[1] - to[1]];
    setMe(code);
    history.replaceState(null, "", `?driver=${code}`);
  }, [data, me, map, close]);
  const toggle = useCallback(() => {
    if (!data) return;
    if (live.current.p >= data.end) seek(0);
    setPlaying((v) => !v);
  }, [data, seek]);

  /** Watch a moment: start a little before it, up close and at real speed. */
  const watch = useCallback((m: Moment) => {
    seek(Math.max(0, m.t - LEAD));
    setClose(true); setSpeed(1); setPlaying(true);
    // On a phone the list is below the map: go up to it, or the moment plays out of sight
    const top = document.querySelector(".replay-map")?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: 0, behavior: still() ? "instant" : "smooth" });
  }, [seek]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement).closest("button, a, select")) return;
      e.preventDefault(); toggle();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [toggle]);

  /** A click on the map follows the nearest car. */
  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!data) return;
    let best = "", least = 40;
    for (const { code } of drivers) {
      if (data.isOut(code, live.current.p)) continue;
      const r = cars.current[code]!.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY);
      if (d < least) { least = d; best = code; }
    }
    if (best) follow(best);
  };

  // The moment the race has reached: the one being watched counts from a little before it happens
  const here = moments.findLastIndex((m) => m.t - LEAD <= now + 0.5);
  // Keep the current moment in view inside the list. Only the list moves, never the page
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const box = listRef.current, row = box?.children[here] as HTMLElement | undefined;
    if (!box || !row || box.scrollHeight <= box.clientHeight) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight * 2 > box.clientHeight) box.scrollTo({ top: box.scrollTop + top - box.clientHeight / 3, behavior: still() ? "instant" : "smooth" });
  }, [here, me, side]);

  const order = data ? data.orderAt(now) : [...drivers].sort((a, b) => a.grid - b.grid).map((d) => d.code);
  const i = order.indexOf(me), ahead = order[i - 1], behind = order[i + 1];
  const lap = data ? data.lapAt(now) : 1;
  const flag = data?.flags.find((f) => f.from <= now && now < f.to)?.kind;
  const racing = flag !== "red" && flag !== "restart";
  const gone = (code: string) => !!data?.isOut(code, now);
  const myLap = data ? Math.min(data.lapsDone(me, now) + 1, driver(me).laps || 1) : 1;
  const over = data && now >= data.lapEnds[LAPS - 1];
  const pitting = (code: string) => !!data?.stops[code].some(([, from, to]) => from <= now && now < (to ?? from));
  /** Gaps to the leader down the order. Timing keeps an old value while a car changes tyres: one smaller than the car in front has is left out. */
  const leads = new Map<string, string>();
  if (data && racing && now > 0) {
    let most = 0;
    for (const code of order) {
      const g = data.gap(code, "lead", now), size = g == null ? -1 : "laps" in g ? g.laps * 1000 : g.s;
      if (size >= most) { most = size; leads.set(code, `+${say(g)}`); }
    }
  }
  const stint = driver(me).stints.find((s) => s.from <= myLap && myLap <= s.to);
  const pass = moments.findLast((m) => m.kind === "up" && m.text.startsWith("Passes"));
  const state = over ? "The winner has finished" : flag ? STATE[flag] : now === 0 ? "On the grid" : "Racing";

  return (
    <main className="replay">
      <div className={pic ? "replay-map dark" : "replay-map"} ref={view} onClick={pick}>
        <div className="replay-photo" ref={photo} style={{ opacity: data ? 1 : 0 }}>
          {pic && <Image src={pic.src} alt={pic.alt} width={1920} height={1080} sizes="200vw" preload draggable={false} />}
          <svg viewBox="0 0 1920 1080" aria-hidden><path className={pic ? "over" : "circuit"} style={{ "--wide": `${14 * unit}px` } as React.CSSProperties} d={`M${outline.map(([x, y]) => map(x, y).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`} /></svg>
        </div>
        {data && drivers.map((d) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={d.code} className="replay-car" ref={(el) => { cars.current[d.code] = el; }} src={image(d.code)} alt="" width={64} height={26} draggable={false} />
        ))}
        {[0, 1, 2].map((n) => <span key={n} className={n ? "replay-name flag" : "replay-name flag team"} style={n ? undefined : teamStyle(driver(me).team)} ref={(el) => { names.current[n] = el; }} aria-hidden />)}
        <div className="replay-lap">
          <h1>{meta.circuit} {meta.year}</h1>
          <div className="heading num">Lap {lap} <span>of {LAPS}</span></div>
          <p className="state">{failed ? "The race could not be loaded. Reload the page to try again." : data ? state : "Loading the race"}</p>
        </div>
      </div>

      {/* Before anything has played, the way straight to the driver's last pass: the part most worth seeing */}
      {now === 0 && !playing && pass ? <button className="replay-say go" onClick={() => watch(pass)}><span className="num">Lap {pass.lap}</span><span><b>Skip ahead</b> {pass.text}</span></button>
        : moments[here] && <p className="replay-say" aria-live="off"><span className="num">Lap {moments[here].lap}</span>{moments[here].text}</p>}

      <div className="replay-bar team" style={teamStyle(driver(me).team)}>
        <div className="replay-keys">
          <button className="btn" onClick={toggle} disabled={!data}>{playing ? "Pause" : data && now >= data.end ? "Play again" : "Play"}</button>
          <div role="group" aria-label="Speed">{SPEEDS.map((v) => <button key={v} aria-pressed={speed === v} onClick={() => setSpeed(v)}>{v}×</button>)}</div>
          <div role="group" aria-label="View">
            <button aria-pressed={!close} onClick={() => setClose(false)}>Whole track</button>
            <button aria-pressed={close} onClick={() => setClose(true)}>Close up</button>
          </div>
          <label>Follow <select value={me} onChange={(e) => follow(e.target.value)}>{[...drivers].sort((a, b) => a.grid - b.grid).map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}</select></label>
        </div>
        <div className="replay-me num">
          <div className="sub">{gone(me) ? "Out" : ordinal(i + 1)}</div>
          <div><b>{surname(me)}</b><p>Started {ordinal(driver(me).grid)}</p></div>
          <dl>
            <div><dt>Ahead</dt><dd>{gone(me) ? "–" : ahead ? <>{surname(ahead)} <span>{racing && now > 0 && data ? say(data.gap(me, "ahead", now)) : ""}</span></> : "Nobody"}</dd></div>
            <div><dt>Behind</dt><dd>{gone(me) ? "–" : behind && !gone(behind) ? <>{surname(behind)} <span>{racing && now > 0 && data ? say(data.gap(behind, "ahead", now)) : ""}</span></> : "Nobody"}</dd></div>
            <div><dt>Tyres</dt><dd>{gone(me) ? "–" : <>{tyreOn(me, myLap)} {stint && stint.from > 1 && <span>since lap {stint.from}</span>}</>}</dd></div>
          </dl>
        </div>
        <div className="replay-time">
          <span className="y small" style={{ top: 0 }}>1st</span><span className="y small" style={{ top: "100%" }}>{ordinal(drivers.length)}</span>
          {data && <Line data={data} places={places} me={me} done={done} />}
          <div className="replay-head" ref={head}><Car code={me} /></div>
          <input type="range" min={0} max={data?.end ?? 1} step={1} value={Math.round(now)} disabled={!data} onChange={(e) => seek(+e.target.value)}
            aria-label="Time in the race" aria-valuetext={`Lap ${lap} of ${LAPS}, ${surname(me)} ${gone(me) ? "out" : ordinal(i + 1)}`} />
        </div>
      </div>

      <div className="replay-side">
        <div className="replay-tabs" role="group" aria-label="Show">
          <button aria-pressed={side === "moments"} onClick={() => setSide("moments")}>Key moments</button>
          <button aria-pressed={side === "order"} onClick={() => setSide("order")}>Running order</button>
        </div>
        {side === "moments" && (
          <ol ref={listRef} className="replay-moments" style={{ "--mark": isPale(driver(me).team) ? "var(--ink)" : lineColour(driver(me).team) } as React.CSSProperties} aria-label={`Key moments of ${surname(me)}'s race. Choose one to watch it`}>
            {moments.map((m, n) => (
              <li key={`${me}${n}`}><button aria-current={n === here ? "step" : undefined} className={n > here ? "ahead" : undefined} onClick={() => watch(m)}>
                <span className="num">Lap {m.lap}</span><span>{m.text}</span>
              </button></li>
            ))}
            {data?.rebuilt && <li className="replay-note small">Most of this race’s car positions are missing from the record. Cars are placed from their lap times and the positions that remain.</li>}
          </ol>
        )}
        {side === "order" && <ol className="replay-order" aria-label="Running order. Choose a driver to follow">
          {drivers.map(({ code }) => {
            const n = order.indexOf(code);
            return (
              <li key={code} style={{ "--n": n } as React.CSSProperties}>
                <button aria-pressed={code === me} className={gone(code) ? "gone" : undefined} onClick={() => follow(code)}>
                  <span className="num">{n + 1}</span>
                  <Car code={code} />
                  <span className="who">{surname(code)}</span>
                  <span className="num gap">{gone(code) ? "Out" : pitting(code) ? "In the pits" : n === 0 ? "Leader" : leads.get(code)}</span>
                </button>
              </li>
            );
          })}
        </ol>}
      </div>
    </main>
  );
}

/** Lays the names of the slowed periods out so none overlap: each starts or ends with its own period, or sits inside it.
 *  Where there is no room for all of them, the least serious one is left out. */
function spread(marks: HTMLElement[], bands: { kind: string; from: number; to: number }[], end: number) {
  const full = (marks[0]?.parentElement?.clientWidth ?? 0) + 24, scale = (full - 24) / end;
  const weight = (kind: string) => (kind === "red" ? 9000 : kind === "sc" ? 600 : 400);
  type Plan = { cost: number; at: (number | null)[] };
  const plan = (i: number, free: number): Plan => {
    if (i === marks.length) return { cost: 0, at: [] };
    const w = marks[i].offsetWidth, a = bands[i].from * scale, b = bands[i].to * scale;
    const rest = plan(i + 1, free);
    let best: Plan = { cost: weight(bands[i].kind) + rest.cost, at: [null, ...rest.at] };
    for (const [left, cost] of [[a, 0], [b - w, 1], [free, 2]]) {
      const inside = left === free && left >= a && left + w <= b;
      if (left < free || left < 0 || left + w > full || (cost === 2 && !inside)) continue;
      const next = plan(i + 1, left + w + 12);
      if (cost + next.cost < best.cost) best = { cost: cost + next.cost, at: [left - a, ...next.at] };
    }
    return best;
  };
  plan(0, 0).at.forEach((by, i) => { marks[i].style.translate = `${by ?? 0}px 0`; marks[i].style.visibility = by === null ? "hidden" : ""; });
}

/** One driver's place through the whole race, with the moments the field was slowed and where they changed tyres. */
function Line({ data, places, me, done }: { data: Data; places: [number, number][]; me: string; done: React.RefObject<SVGRectElement | null> }) {
  const { drivers, LAPS } = useRace();
  const x = (t: number) => t / data.end, y = (n: number) => (n - 1) / (drivers.length - 1);
  const until = data.out[me] ?? data.end;
  const path = places.map(([t, n], i) => (i ? `H${x(t)}V${y(n)}` : `M0 ${y(n)}`)).join("") + `H${x(until)}`;
  const bands = data.flags.filter((f) => f.kind === "vsc" || f.kind === "red" || (f.kind === "sc" && !data.flags.some((g) => g.kind === "red" && g.from === f.to)));
  const marks = useRef<(HTMLSpanElement | null)[]>([]);
  useLayoutEffect(() => {
    const all = marks.current.slice(0, bands.length).filter((m) => m !== null);
    if (!all.length) return;
    const lay = () => spread(all, bands, data.end), watcher = new ResizeObserver(lay);
    lay(); all.forEach((m) => watcher.observe(m)); watcher.observe(all[0].parentElement!);
    return () => watcher.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the periods come from the race, which is what data is
  }, [data]);
  return (
    <>
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
        <defs><clipPath id="played"><rect ref={done} x={0} y={-1} width={0} height={3} /></clipPath></defs>
        {data.flags.map((f) => <rect key={f.from} className="band" x={x(f.from)} width={x(f.to) - x(f.from)} y={-0.1} height={1.2} />)}
        <path d={path} /><path d={path} className="done" clipPath="url(#played)" />
      </svg>
      {bands.map((f, i) => <span key={f.from} ref={(m) => { marks.current[i] = m; }} className="mark small" style={{ left: `${x(f.from) * 100}%` }}>{f.kind === "red" ? "Race stopped" : f.kind === "vsc" ? "Everyone slowed" : "Safety car"}</span>)}
      {data.stops[me].map(([lap, t]) => <span key={lap} className="stop" style={{ left: `${x(t) * 100}%`, top: `${y(places.filter(([a]) => a <= t).at(-1)?.[1] ?? 1) * 100}%` }} title={`New tyres, lap ${lap}`} />)}
      {Array.from({ length: Math.floor(LAPS / 10) }, (_, n) => (n + 1) * 10).map((l) => <span key={l} className="x small num" style={{ left: `${x(data.lapEnds[l - 2]) * 100}%` }}>Lap {l}</span>)}
    </>
  );
}
