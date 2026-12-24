"use client";
import { FinishRoad } from "./FinishRoad";
import { Share } from "./Share";
import { useRace } from "@/lib/RaceContext";
import type { Block } from "@/lib/story";
import { highlights } from "@/races/highlights";

/** How it ended: the first cars at the line, and the ways on. Everyone's place is on the race's own page. */
export function Result({ title, text, cars, notes }: Extract<Block, { type: "result" }>) {
  const { drivers, surname, hero, meta, slug } = useRace();
  const video = highlights(meta.date);
  const first = drivers.filter((d) => d.finish && d.laps === meta.laps).sort((a, b) => a.finish! - b.finish!).slice(0, cars);
  return (
    <section className="ending" aria-labelledby="ending-title">
      <div className="wrap"><h2 className="heading" id="ending-title">{title}</h2></div>
      <FinishRoad cars={first.map((d, i) => ({ code: d.code, surname: surname(d.code), team: d.team, place: d.finish!, gap: i ? d.time! : 0 }))} />
      <div className="wrap ending-foot">
        <p>{text} <span className="quiet">The cars are drawn as far apart as they really were.</span></p>
        <div className="acts">
          <a className="btn" href={`/${slug}/replay?driver=${hero}`}>Watch any driver’s race</a>
          <a className="btn plain" href={`/${slug}/result`}>Full result</a>
          {video && <a className="btn plain" href={video} target="_blank" rel="noreferrer">Official highlights</a>}
          <Share />
        </div>
        <details className="ending-notes">
          <summary>Where the numbers and pictures come from</summary>
          <div className="notes">{notes.map((n) => <div key={n.title}><h3 className="card-title">{n.title}</h3><p>{n.text}</p></div>)}</div>
        </details>
      </div>
    </section>
  );
}
