"use client";
import { Car } from "./Car";
import { clamp } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import type { Lanes } from "@/lib/story";
import { useSize } from "@/lib/useSize";

/** Every car on one line by gap to the leader. The leader is on the right, as if racing that way.
 *  `lanes` says which way each car steps aside when another is alongside, chosen per strip so that cars overlap as little as possible. */
export function GapStrip({ laps, span, lanes, bleed }: { laps: number; span: number; lanes: Lanes; bleed?: boolean }) {
  const { orderAt, surname, hero, rival, also } = useRace();
  // Named cars, back to front, and the class that styles each name
  const named = [...also.map((c) => [c, "also"]), [rival, "rival"], [hero, "hero"]];
  const role = new Map(named as [string, string][]), order = named.map(([c]) => c);
  const [ref, { w }] = useSize<HTMLDivElement>(1200, 0);
  const big = w < 600 ? 50 : w < 1000 ? 82 : 116;
  const size = { hero: big, key: big * 0.84, car: big * 0.7 };
  const lane = size.hero * 0.4;
  const cars = orderAt(laps).filter((r) => r.gap <= span).map((r) => {
    const key = role.has(r.code);
    return { ...r, key, len: r.code === hero ? size.hero : key ? size.key : size.car, x: w * (0.04 + 0.86 * (1 - r.gap / span)) };
  });
  return (
    <div className="strip" ref={ref} style={{ "--hero": `${big}px` } as React.CSSProperties} aria-hidden>
      {/* the surface runs past underneath as the laps go by */}
      <div className={bleed ? "track bleed" : "track"} style={{ backgroundPositionX: -laps * 1600 }} />
      {cars.map((c) => {
        // 0 with clear track around the car, 1 once another car's bodywork would touch it
        const close = Math.max(0, ...cars.filter((o) => o !== c).map((o) => clamp((1.5 - Math.abs(o.x - c.x) / ((o.len + c.len) / 2)) / 0.45)));
        const y = close * (lanes[c.code] ?? 0) * lane;
        return (
          <div key={c.code} className={c.key ? `car key ${role.get(c.code)}` : "car"} style={{ transform: `translateX(${c.x}px)`, zIndex: order.indexOf(c.code) + 1 }}>
            <Car code={c.code} style={{ width: c.len, transform: `translate(-50%, calc(-50% + ${y}px))` }} />
            {c.key && <span className="tag">{surname(c.code)}</span>}
          </div>
        );
      })}
      <div className="axis small num"><span>{span} seconds behind the leader</span><span>Leader</span></div>
    </div>
  );
}

export function Order({ laps, rows = 8 }: { laps: number; rows?: number }) {
  const { orderAt, surname, hero } = useRace();
  return (
    <ol className="order num">
      {orderAt(laps).slice(0, rows).map((r, i) => (
        <li key={r.code} className={r.code === hero ? "key" : undefined}>
          <span>{i + 1}</span><span>{surname(r.code)}</span><span>{i === 0 ? "Leader" : `+${r.gap.toFixed(1)}`}</span>
        </li>
      ))}
    </ol>
  );
}
