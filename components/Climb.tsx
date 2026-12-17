"use client";
import { GapStrip, Order } from "./GapStrip";
import { teamStyle } from "@/lib/livery";
import { ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Block, beat } from "@/lib/story";
import { useProgress } from "@/lib/useProgress";

export function Climb({ from, to, beats, lanes, span }: Extract<Block, { type: "climb" }>) {
  const { orderAt, hero, driver } = useRace();
  const [ref, p] = useProgress<HTMLElement>();
  const laps = from + Math.min(1, p * 1.08) * (to - from);
  const lap = Math.round(laps);
  return (
    <section className="scene" ref={ref} style={{ "--len": 5 } as React.CSSProperties}>
      <div className="stage team" style={teamStyle(driver(hero).team)}><div className="wrap climb">
        <div className="top">
          <div>
            <div className="label num quiet">Lap {lap}</div>
            <h3 className="display num" style={{ marginTop: 12 }}>{ordinal(orderAt(laps).findIndex((r) => r.code === hero) + 1)}</h3>
            <p className="now">{beat(beats, lap)}</p>
          </div>
          <Order laps={laps} />
        </div>
        <GapStrip lanes={lanes} laps={laps} span={span} bleed />
      </div></div>
    </section>
  );
}
