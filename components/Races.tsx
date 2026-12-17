import { teamStyle } from "@/lib/livery";

export type RaceRow = { round: number; place: string; race: string; date: string; team: string; winner: string; line: string; watch?: string; story?: string; video?: string; circuit?: string };

/** Every race of the season with its circuit, Pointing at one puts it in the winner's colour and draws one lap. */
export function Races({ title, rows }: { title: string; rows: RaceRow[] }) {
  return (
    <section className="races" id="races" aria-labelledby="races-title">
      <h2 id="races-title" className="heading">{title}</h2>
      <ol>
        {rows.map((r) => (
          <li key={r.round} className="team" style={teamStyle(r.team)}>
            <h3 className="card-title">{r.watch ? <a href={`/${r.watch}/replay`} aria-label={`Watch the ${r.race}`}>{r.place}</a> : r.place}</h3>
            <p>{r.date}</p>
            {r.circuit && <svg viewBox="0 0 1000 1000" aria-hidden><path d={r.circuit} pathLength={1} /></svg>}
            <p className="races-won"><b>{r.winner}</b> {r.line}</p>
            <p className="races-more">
              {r.story && <a href={r.story} aria-label={`Read the story of the ${r.race}`}>Story</a>}
              {r.video && <a href={r.video} target="_blank" rel="noreferrer" aria-label={`Official highlights of the ${r.race}, on YouTube`}>Highlights</a>}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
