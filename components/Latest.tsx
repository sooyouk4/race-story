import { teamStyle } from "@/lib/livery";
import type { RaceRow } from "./Races";

/** The newest race along the foot of the opening film: its first three, and the way to its result. */
export function Latest({ row }: { row: RaceRow }) {
  return (
    <a className="latest" href={`/${row.slug}/result`}>
      <span className="latest-race"><span>Latest race</span><b>{row.place}</b></span>
      <ol className="num">
        {row.podium.map((d, i) => <li key={d.code} style={teamStyle(d.team)}><i>{i + 1}</i><span><b>{d.name}</b><span>{d.time}</span></span></li>)}
      </ol>
      <span className="latest-go">Full result</span>
    </a>
  );
}
