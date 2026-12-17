"use client";
import { useRace } from "@/lib/RaceContext";
import type { Block } from "@/lib/story";

const DRAWN = ["Hard", "Medium", "Soft", "Intermediate"];

/** A tyre as it looks on the car: the band on its side tells the type. Pictures by design/shots/make_tyres.py. */
function Tyre({ type }: { type: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="tyre">{DRAWN.includes(type) && <img src={`/tyres/${type.toLowerCase()}.webp`} alt="" width={320} height={320} loading="lazy" />}{type}</span>;
}

/** Which tyres some cars had before a lap and after it, read from the race's stints. */
export function Tyres({ title, text, before, after, drivers }: Extract<Block, { type: "tyres" }>) {
  const { surname, tyreOn } = useRace();
  return (
    <section className="wrap block split">
      <div>
        <h2 className="heading">{title}</h2>
        <p className="quiet">{text}</p>
      </div>
      <dl className="rows tyres">
        <div className="head small"><dt>Driver</dt><dd>Before</dd><dd>After</dd></div>
        {drivers.map((d) => <div key={d}><dt>{surname(d)}</dt><dd><Tyre type={tyreOn(d, before)} /></dd><dd><Tyre type={tyreOn(d, after)} /></dd></div>)}
      </dl>
    </section>
  );
}
