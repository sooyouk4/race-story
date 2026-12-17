"use client";
import { useState } from "react";
import { GapStrip } from "./GapStrip";
import { ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import type { Lanes } from "@/lib/story";

/** The running order between two laps, moved by hand, with where the story's driver stands. */
export function Slider({ from, to, start, span, lanes }: { from: number; to: number; start: number; span: number; lanes: Lanes }) {
  const { orderAt, surname, hero } = useRace();
  const [laps, setLaps] = useState(start);
  const order = orderAt(laps);
  const i = order.findIndex((r) => r.code === hero);
  const ahead = order[i - 1];
  const me = surname(hero);
  return (
    <div>
      <div className="facts num">
        <div><div className="sub">{ordinal(i + 1)}</div><p>{me}&rsquo;s place</p></div>
        <div><div className="sub">{order[i].gap.toFixed(1)} s</div><p>Behind the leader</p></div>
        <div><div className="sub">{ahead ? surname(ahead.code) : "Nobody"}</div><p>Next car ahead</p></div>
      </div>
      <GapStrip lanes={lanes} laps={laps} span={span} />
      <div className="slider">
        <input type="range" min={from} max={to} step={0.05} value={laps} onChange={(e) => setLaps(+e.target.value)}
          aria-label="Laps completed" aria-valuetext={`Lap ${Math.floor(laps)}: ${me} ${ordinal(i + 1)}, ${order[i].gap.toFixed(1)} seconds behind the leader`} />
        <div className="ticks small num" aria-hidden>
          {Array.from({ length: to - from + 1 }, (_, k) => from + k).map((l) => <span key={l} className={Math.round(laps) === l ? "on" : undefined}>{l}</span>)}
        </div>
      </div>
    </div>
  );
}
