import { carImage } from "@/lib/livery";
import { ordinal } from "@/lib/race";

export type SeasonRace = { round: number; race: string; place: string; date: string; winner: string; name: string; surname: string; team: string; grid: number };

/** Every race of the season side by side. Each winner's car sits where it started on the grid,
 *  with a line up to first place: the longer the line, the further it came. Races that can be watched link to their replay.
 *  On a phone the chart turns on its side: one row per race, the front of the grid on the left. */
export function Season({ races, cars, links, named }: { races: SeasonRace[]; cars: number; links: Record<string, string>; named: string[] }) {
  return (
    <figure className="season">
      <div className="season-axis small quiet" aria-hidden><span>Started 1st</span><span>{ordinal(cars)}</span></div>
      <ol className="season-races">
        {races.map((r) => {
          const href = links[r.date];
          const at = (r.grid - 1) / (cars - 1);
          const body = (
            <>
              <span className="season-lane" style={{ "--at": at.toFixed(4) } as React.CSSProperties}>
                <span className="season-climb" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="season-car" src={carImage(r.team)} alt="" width={640} height={256} draggable={false} />
              </span>
              <span className="season-place small">{r.place}</span>
            </>
          );
          const said = `Round ${r.round}, ${r.place}: ${r.name} started ${ordinal(r.grid)} and won.`;
          return (
            <li key={r.round} className={[href && "told", (r.grid > 3 || named.includes(r.date)) && "far"].filter(Boolean).join(" ")}>
              {href ? <a href={href} aria-label={`${said} Watch the race.`}>{body}</a> : <div role="img" aria-label={said}>{body}</div>}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
