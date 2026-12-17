"use client";
import { useEffect, useState } from "react";
import { bigCar, teamStyle } from "@/lib/livery";
import { clamp, ordinal } from "@/lib/race";
import { type Year, climb, sumUp } from "@/lib/season";

export type SeasonRace = { round: number; race: string; place: string; date: string; winner: string; name: string; surname: string; team: string; grid: number };

/** Every race of the season side by side, for the winners or for one driver.
 *  Winners: each car sits where it started, with a line up to first place: the longer the line, the further it came.
 *  One driver: the car sits where it finished, and the line runs back to where it started. Races that can be watched link to their replay.
 *  On a phone the chart turns on its side: one row per race, the front of the grid on the left. */
export function Season({ title, text, races, cars, links, named, years }: { title: string; text: string; races: SeasonRace[]; cars: number; links: Record<string, string>; named: string[]; years: Year[] }) {
  const [who, setWho] = useState("");
  const year = years.find((y) => y.code === who);
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("season")?.toUpperCase();
    if (!code || !years.some((y) => y.code === code)) return;
    setWho(code);
    document.getElementById("season")?.scrollIntoView({ behavior: "instant" });
  }, [years]);
  const choose = (code: string) => {
    setWho(code);
    history.replaceState(null, "", code ? `?season=${code}#season` : location.pathname);
  };
  const at = (n: number) => (clamp(n, 1, cars) - 1) / (cars - 1);
  const team = year?.runs.findLast((r) => r)?.team;
  const best = year ? climb(year) : -1;

  return (
    <section className={team ? "front team" : "front dark"} style={team ? teamStyle(team) : undefined} id="season" aria-labelledby="season-title">
      <div className="front-chart">
        <h2 className="heading" id="season-title">{year ? `${year.surname}’s season` : title}</h2>
        <p aria-live="polite">{year ? sumUp(year, races.map((r) => r.place)) : text}</p>
        {year && <p className="quiet small">Each car is where {year.surname} finished, and the ring is the start, where it was more than three places away. A faded car did not finish.</p>}
      </div>
      <div className="front-names" role="group" aria-label="Whose season to show">
        <button aria-pressed={!who} onClick={() => choose("")}>Every winner</button>
        {years.map((y) => <button key={y.code} aria-pressed={who === y.code} aria-label={y.name} onClick={() => choose(y.code)}>{y.surname}</button>)}
      </div>
      <figure className={year ? "season one" : "season"}>
        <div className="season-axis small quiet" aria-hidden><span>{year ? "1st" : "Started 1st"}</span><span>{ordinal(cars)}</span></div>
        <ol className="season-races">
          {races.map((r, i) => {
            const run = year ? year.runs[i] : { grid: r.grid, finish: 1, team: r.team };
            const href = links[r.date] && (year ? `${links[r.date]}?driver=${who}` : links[r.date]);
            const car = run && (year ? run.finish ?? run.grid : run.grid), end = run && (run.finish ?? run.grid);
            const top = run ? Math.min(at(run.grid), at(end!)) : 0, long = run ? Math.abs(at(run.grid) - at(end!)) : 0;
            const body = (
              <>
                <span className="season-lane" style={{ "--at": at(car ?? 1).toFixed(4), "--start": at(run?.grid ?? 1).toFixed(4), "--top": top.toFixed(4), "--long": long.toFixed(4) } as React.CSSProperties}>
                  {run && <>
                    <span className={year && run.finish && run.finish > run.grid ? "season-climb lost" : "season-climb"} />
                    {/* A start close to the finish would hide under the car */}
                    {year && run.finish && Math.abs(run.grid - run.finish) > 3 && <span className="season-start" />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={run.finish ? "season-car" : "season-car out"} src={bigCar(run.team)} alt="" width={1174} height={419} draggable={false} />
                  </>}
                </span>
                {year && <span className="season-end small num">{run ? (run.finish ? ordinal(run.finish) : "Out") : "–"}</span>}
                <span className="season-place small">{r.place}</span>
              </>
            );
            const said = `Round ${r.round}, ${r.place}: ` + (!year ? `${r.name} started ${ordinal(r.grid)} and won.`
              : !run ? `${year.name} did not race.` : `${year.name} started ${ordinal(run.grid)} and ${run.finish ? `finished ${ordinal(run.finish)}` : "did not finish"}.`);
            const label = year ? i === best || ((i === 0 || i === races.length - 1) && Math.abs(i - best) > 1) : r.grid > 3 || named.includes(r.date);
            return (
              <li key={r.round} style={year ? undefined : teamStyle(r.team)} className={[href && run && "told", label && "far"].filter(Boolean).join(" ")}>
                {href && run ? <a href={href} aria-label={`${said} Watch the race.`}>{body}</a> : <div role="img" aria-label={said}>{body}</div>}
              </li>
            );
          })}
        </ol>
      </figure>
    </section>
  );
}
