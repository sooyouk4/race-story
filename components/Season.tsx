import { bigCar, teamStyle } from "@/lib/livery";
import { clamp, ordinal } from "@/lib/race";
import { type Year, sumUp } from "@/lib/season";

export type SeasonRace = { round: number; place: string; slug?: string };

/** One driver's year, race by race: the car is at the place they finished, and the line runs back to the place they started.
 *  Each race leads to its replay, following this driver. On a phone the chart turns on its side: one row per race, first place on the left. */
export function Season({ year, races, cars }: { year: Year; races: SeasonRace[]; cars: number }) {
  const at = (n: number) => (clamp(n, 1, cars) - 1) / (cars - 1);
  const team = year.runs.findLast((r) => r)!.team;
  return (
    <section className="front team" style={teamStyle(team)} aria-labelledby="season-title">
      <div className="front-chart">
        <h1 className="display" id="season-title">{year.name}</h1>
        <div>
          <p>{sumUp(year, races.map((r) => r.place))}</p>
          <p>The car is at the place {year.surname} finished. The line runs back to the place at the start.</p>
          <ul className="season-key small">
            <li><i />Gained places</li>
            <li><i className="lost" />Lost places</li>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <li><img src={bigCar(team)} alt="" width={1174} height={419} />Did not finish</li>
          </ul>
          <p className="small">Pick a race to watch it, following {year.surname}.</p>
        </div>
      </div>
      <figure className="season">
        <div className="season-axis small" aria-hidden><span>1st</span><span>{ordinal(cars)}</span></div>
        <ol className="season-races" style={{ "--races": races.length } as React.CSSProperties}>
          {races.map((r, i) => {
            const run = year.runs[i], end = run && (run.finish ?? run.grid);
            const said = `${r.place}: ` + (!run ? "did not race." : `started ${ordinal(run.grid)}, ${run.finish ? `finished ${ordinal(run.finish)}` : "did not finish"}.`);
            const body = (
              <>
                <span className="season-end num">{run ? (run.finish ?? "Out") : "–"}</span>
                <span className="season-lane" style={run ? { "--at": at(end!).toFixed(4), "--top": Math.min(at(run.grid), at(end!)).toFixed(4), "--long": Math.abs(at(run.grid) - at(end!)).toFixed(4) } as React.CSSProperties : undefined}>
                  {run && <>
                    <span className={run.finish && run.finish > run.grid ? "season-climb lost" : "season-climb"} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className={run.finish ? "season-car" : "season-car out"} src={bigCar(run.team)} alt="" width={1174} height={419} draggable={false} />
                  </>}
                </span>
                <span className="season-place">{r.place}</span>
              </>
            );
            return (
              <li key={r.round}>
                {r.slug && run ? <a href={`/${r.slug}/replay?driver=${year.code}`} aria-label={`${said} Watch the race.`}>{body}</a> : <div role="img" aria-label={said}>{body}</div>}
              </li>
            );
          })}
        </ol>
      </figure>
    </section>
  );
}
