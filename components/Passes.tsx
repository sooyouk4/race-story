"use client";
import { useMemo } from "react";
import { clamp, lerp } from "@/lib/race";
import { teamStyle } from "@/lib/livery";
import { useRace } from "@/lib/RaceContext";
import { type Block, beat } from "@/lib/story";
import { useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Point = [number, number];

/** How flat the circuit lies: 1 is seen from straight above. */
const TILT = 0.52;
/** Overtakes within this many metres of track stand on the same pile. */
const PILE = 36;

/** The circuit lying on the ground. Every overtake lands as a block where it happened, so a busy place grows into a tower. */
export function Passes({ len, turn, beats, marks }: Extract<Block, { type: "passes" }>) {
  const { passes, outline, LAPS, driver } = useRace();
  const [ref, p] = useProgress<HTMLElement>();
  const [map, { w, h }] = useSize<HTMLDivElement>(820, 640);
  // Runs a little past the last lap, so that the last blocks land too
  const at = lerp(0, LAPS + 0.5, clamp(p / 0.88)), laps = Math.min(at, LAPS), small = w < 600;

  const { line, blocks, put, unit, wide } = useMemo(() => {
    const a = (turn * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), n = outline.length;
    const flat = ([x, y]: Point): Point => [cos * x - sin * y, -(sin * x + cos * y) * TILT];
    const all = outline.map(flat), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
    const [x0, x1, y1] = [Math.min(...xs), Math.max(...xs), Math.max(...ys)], side = small ? 14 : 24, foot = small ? 56 : 64;
    const k = Math.min((w - side * 2) / (x1 - x0), (h * 0.66 - foot) / (y1 - Math.min(...ys)));
    const put = (q: Point): Point => { const [x, y] = flat(q); return [w / 2 + k * (x - (x0 + x1) / 2), h - foot + k * (y - y1)]; };

    const along = [0];
    for (let i = 1; i <= n; i++) along.push(along[i - 1] + Math.hypot(outline[i % n][0] - outline[i - 1][0], outline[i % n][1] - outline[i - 1][1]));
    const piles = new Map<number, number>();
    const set = passes.map(([lap, x, y, by, , first]) => {
      let i = 0, best = Infinity;
      outline.forEach((q, j) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; i = j; } });
      const pile = Math.floor(along[i] / PILE), level = piles.get(pile) ?? 0;
      piles.set(pile, level + 1);
      const mid = (pile + 0.5) * PILE, j = Math.max(along.findIndex((m) => m > mid), 1) - 1, f = clamp((mid - along[j]) / (along[j + 1] - along[j] || 1));
      const [bx, bz] = put([lerp(outline[j % n][0], outline[(j + 1) % n][0], f), lerp(outline[j % n][1], outline[(j + 1) % n][1], f)]);
      return { lap, x: bx, y: bz, level, by, first: first === 1 };
    });
    // As tall as the space above each pile allows
    const unit = Math.min(small ? 14 : 20, ...set.map((b) => (b.y - 12) / (b.level + 1)));
    return { line: `M${outline.map((q) => put(q).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`, blocks: set.sort((a, b) => a.y - b.y || a.level - b.level), put, unit, wide: Math.max(PILE * k * 0.8, 5) };
  }, [outline, passes, turn, w, h, small]);

  const now = blocks.filter((b) => b.lap <= at), gap = unit > 6 ? 1.5 : 1;
  return (
    <section className="scene" ref={ref} style={{ "--len": len } as React.CSSProperties}>
      <div className="stage passes dark">
        <div className="wrap passes-in">
          <div className="passes-copy">
            <div className="label num">Lap {Math.min(Math.floor(laps) + 1, LAPS)}</div>
            <h2 className="display num">{now.length} <span>overtakes</span></h2>
            <p>{beat(beats, laps)}</p>
            <ul className="passes-key"><li><i />One overtake</li><li><i className="first" /><i className="first" />For first place</li></ul>
          </div>
          <div className="passes-map" ref={map}>
            <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`The circuit seen at an angle, with ${now.length} overtakes piled up where they happened`}>
              <path className="road" d={line} /><path className="road mid" d={line} />
              {now.map((b) => {
                // A new block comes down onto its pile during a third of a lap
                const up = clamp(1 - (at - b.lap) / 0.3) ** 2;
                const x = b.x, y = b.y - b.level * unit - up * 70, tall = unit - gap, side = wide / 2, deep = side * TILT;
                return (
                  <g key={`${b.x}-${b.level}`} className={b.first ? "first" : undefined} style={b.first ? teamStyle(driver(b.by).team) : undefined} opacity={1 - up * 0.7}>
                    <path className="lit" d={`M${x - side} ${y}l${side} ${deep}v${-tall}l${-side} ${-deep}z`} />
                    <path className="shade" d={`M${x + side} ${y}l${-side} ${deep}v${-tall}l${side} ${-deep}z`} />
                    <path d={`M${x - side} ${y - tall}l${side} ${deep}l${side} ${-deep}l${-side} ${-deep}z`} />
                  </g>
                );
              })}
            </svg>
            {marks?.map((m) => {
              // The name stands in front of the track, square to it: the blocks rise behind
              const i = outline.reduce((best, q, j) => (Math.hypot(q[0] - m.at[0], q[1] - m.at[1]) < Math.hypot(outline[best][0] - m.at[0], outline[best][1] - m.at[1]) ? j : best), 0), n = outline.length;
              const [x, y] = put(outline[i]), [ax, ay] = put(outline[(i - 3 + n) % n]), [bx, by] = put(outline[(i + 3) % n]);
              const long = Math.hypot(bx - ax, by - ay) || 1, front = bx > ax ? 1 : -1, nx = (front * (ay - by)) / long, ny = (front * (bx - ax)) / long;
              const off = (v: number) => `calc(${(clamp(v * 3, -1, 1) * 50 - 50).toFixed(1)}% + ${(v * (small ? 12 : 18)).toFixed(1)}px)`;
              const count = passes.filter(([lap, px, py]) => lap <= at && px >= m.box[0] && px <= m.box[1] && py >= m.box[2] && py <= m.box[3]).length;
              // Kept inside the map's own width
              const room = `${m.text}: 00`.length * 6.5 + 20 + (small ? 12 : 18);
              return <span key={m.text} className="flag num" style={{ left: clamp(x, nx < -0.3 ? room : 0, nx > 0.3 ? w - room : w), top: y, transform: `translate(${off(nx)}, ${off(ny)})`, opacity: laps >= m.from ? 1 : 0 }}>{m.text}: {count}</span>;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
