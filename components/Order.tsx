"use client";
import { useState } from "react";
import { carImage, isPale, teamStyle } from "@/lib/livery";
import { ordinal } from "@/lib/race";
import { type Told, tell } from "@/lib/tell";

export type Row = Told & { surname: string; slug: string; team: string };

const middle = (row: number) => row - 0.5;
/** Room after the last lap, as a part of the race: the officials' order settles in it, and the picked car stands there. */
const AFTER = 0.13;

/** From the start, through the place at the end of every lap. Whoever stopped early ends at their last lap. */
function points(d: Row, laps: number): [x: number, row: number][] {
  const driven = d.pos.slice(0, d.laps).flatMap((p, i): [number, number][] => (p ? [[i + 1, p]] : []));
  return [[0, d.grid], ...driven, ...(d.finish ? [[laps * 1.025, d.finish], [laps * (1 + AFTER), d.finish]] as [number, number][] : [])];
}
const line = (at: [number, number][]) => `M${at.map(([x, row]) => `${x} ${middle(row)}`).join("L")}`;

/** The row a line is on at `x` laps, or nothing once it has ended. */
function rowAt(at: [number, number][], x: number) {
  const i = at.findIndex(([to]) => to >= x);
  if (i < 1) return i ? null : at[0][1];
  const [a, from] = at[i - 1], [b, to] = at[i];
  return from + ((to - from) * (x - a)) / (b - a);
}

/** Everyone's place on every lap, from the start to the finish. `rows` is in finishing order, those who did not finish last. One driver's line is in colour: the one picked, or pointed at. */
export function Order({ race, laps, first, rows }: { race: string; laps: number; first: string; rows: Row[] }) {
  const [picked, pick] = useState(first), [over, point] = useState<string | null>(null);
  const on = rows.find((d) => d.code === (over ?? picked))!, full = laps * (1 + AFTER), told = tell(on, rows, laps);
  const moved = rows.some((d) => d.finish && d.laps === laps && d.pos[laps - 1] && d.pos[laps - 1] !== d.finish);
  const ticks = [20, 40, 60].filter((lap) => lap < laps - 5);
  const way = points(on, laps), [endX, endRow] = way.at(-1)!;
  const count = Math.max(rows.length, ...rows.map((d) => d.grid));
  const hand = (code: string) => ({ onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") point(code); }, onPointerLeave: () => point(null), onClick: () => pick(code) });
  /** The line nearest to the pointer, when one is near. */
  const near = (e: React.MouseEvent) => {
    const box = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * full, row = ((e.clientY - box.top) / box.height) * count + 0.5;
    let best: string | null = null, gap = 0.6;
    for (const d of rows) {
      const r = rowAt(points(d, laps), x);
      if (r != null && Math.abs(r - row) < gap) { best = d.code; gap = Math.abs(r - row); }
    }
    return best;
  };
  return (
    <section className="order" aria-labelledby="order-title" style={{ ...teamStyle(on.team), "--count": count } as React.CSSProperties}>
      <div className="order-say">
        <h2 className="sub" id="order-title" aria-live="polite"><span className="team">{on.surname}</span> {told.title}</h2>
        <div className="order-one">
          <p>{told.text}</p>
          <div className="acts">
            <a className="btn" href={`/${race}/replay?driver=${on.code}`}>Follow {on.surname}</a>
            <a className="btn plain" href={`/drivers/${on.slug}`}>See the season</a>
          </div>
        </div>
        <p className="order-hint">Each line is a driver’s place at the end of every lap. Sudden drops are mostly stops for new tyres.{moved && " Lines that bend after the finish show penalties changing the order."}</p>
      </div>
      <div className="order-chart">
        <p aria-hidden>Start</p><p />
        <p aria-hidden>Finish</p>
        <ol aria-hidden>
          {rows.map((d) => (
            <li key={d.code} className={d === on ? "on" : undefined} style={{ gridRow: d.grid }} {...hand(d.code)}><span>{d.surname}</span><b>{d.grid}</b></li>
          ))}
        </ol>
        <div className="order-lines" aria-hidden onPointerMove={(e) => { if (e.pointerType === "mouse") point(near(e)); }} onPointerLeave={() => point(null)} onClick={(e) => { const code = near(e); if (code) pick(code); }}>
          <svg viewBox={`0 0 ${full} ${count}`} preserveAspectRatio="none">
            {rows.map((d) => <path key={d.code} d={line(points(d, laps))} />)}
            <path className="flag-line" d={`M${laps} 0V${count}`} />
          </svg>
          <svg key={on.code} className="on" viewBox={`0 0 ${full} ${count}`} preserveAspectRatio="none">{isPale(on.team) && <path className="edge" d={line(way)} />}<path d={line(way)} /></svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={`${on.code} car`} src={carImage(on.team)} alt="" width={640} height={256} className={on.finish ? undefined : "out"} style={{ "--x": `${(endX / full) * 100}%`, top: `${(middle(endRow) / count) * 100}%` } as React.CSSProperties} />
          {ticks.map((lap) => <small key={lap} style={{ left: `${(lap / full) * 100}%` }}>Lap {lap}</small>)}
        </div>
        <ol>
          {rows.map((d) => (
            <li key={d.code} className={d === on ? "on" : undefined}>
              <button type="button" aria-pressed={d.code === picked} aria-label={`${d.finish ? ordinal(d.finish) : "Out"}, ${d.surname}, started ${ordinal(d.grid)}`} {...hand(d.code)}><b>{d.finish ?? "Out"}</b><span>{d.surname}</span></button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
