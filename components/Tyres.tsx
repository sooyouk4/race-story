"use client";
import { useRace } from "@/lib/RaceContext";
import type { Block } from "@/lib/story";

/** Which tyres some cars had before a lap and after it, read from the race's stints. */
export function Tyres({ title, text, before, after, drivers }: Extract<Block, { type: "tyres" }>) {
  const { surname, tyreOn } = useRace();
  return (
    <section className="wrap block split">
      <div>
        <h2 className="heading">{title}</h2>
        <p className="quiet">{text}</p>
      </div>
      <dl className="rows">
        <div className="head small"><dt>Driver</dt><dd>Before</dd><dd>After</dd></div>
        {drivers.map((d) => <div key={d}><dt>{surname(d)}</dt><dd>{tyreOn(d, before)}</dd><dd>{tyreOn(d, after)}</dd></div>)}
      </dl>
    </section>
  );
}
