"use client";
import { useState } from "react";
import { Car } from "./Car";
import { teamStyle } from "@/lib/livery";
import type { Driver } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { highlights } from "@/races/highlights";

const clock = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${(s % 60).toFixed(3).padStart(6, "0")}`;

export function Result({ title, link }: { title: string; link?: { href: string; label: string } }) {
  const { drivers, LAPS, hero, meta } = useRace();
  const video = highlights(meta.date);
  const [all, setAll] = useState(false);
  /** The winner's time, then how far behind everyone else was, as Formula 1 publishes it. */
  const behind = (d: Driver) => {
    if (!d.finish) return "Did not finish";
    if (d.finish === 1) return clock(d.time!);
    const laps = LAPS - d.laps;
    return laps ? `${laps} ${laps > 1 ? "laps" : "lap"} behind` : `+${d.time!.toFixed(3)} s`;
  };
  return (
    <section className="wrap block" id="result">
      <h2 className="heading">{title}</h2>
      <table className={all ? "result num all" : "result num"}>
        <thead className="small"><tr><th scope="col">Finished</th><th scope="col">Driver</th><th scope="col">Started</th><th scope="col">Time</th></tr></thead>
        <tbody>
          {drivers.map((d) => (
            <tr key={d.code} className={d.code === hero ? "hero team" : undefined} style={d.code === hero ? teamStyle(d.team) : undefined}>
              <td>{d.finish ?? <span aria-label="Did not finish">–</span>}</td>
              <th scope="row"><div><Car code={d.code} /><span>{d.name}</span><span className="small">{d.team}</span></div></th>
              <td>{d.grid}</td>
              <td>{behind(d)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="result-acts">
        {link && <a className="btn" href={link.href}>{link.label}</a>}
        {video && <a className="btn plain" href={video} target="_blank" rel="noreferrer">Official highlights</a>}
        <button className={link ? "btn plain" : "btn"} aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show the top ten" : `Show all ${drivers.length}`}</button>
      </div>
    </section>
  );
}
