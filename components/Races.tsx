"use client";
import { useEffect, useRef, useState } from "react";

export type RaceRow = { round: number; place: string; race: string; date: string; line: string; watch?: string; story?: string; video?: string; circuit?: string };

/** Every race of the season by name, with its circuit beside it. Scrolling walks through the list from the first race to the last
 *  while the circuit stays in place, and only then does the page move on. The pointer picks a race too. */
export function Races({ rows }: { rows: RaceRow[] }) {
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null), stage = useRef<HTMLDivElement>(null);
  const [walked, setWalked] = useState(0);
  const [over, setOver] = useState<number | null>(null);
  const at = Math.min(over ?? walked, rows.length - 1);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // The list is seen below the bar, and on a phone below the circuit as well
      const bar = 56, ceiling = bar + (window.innerWidth < 768 ? stage.current!.offsetHeight : 0);
      const top = box.current!.getBoundingClientRect().top, end = list.current!.getBoundingClientRect().bottom;
      const p = (ceiling - top) / Math.max(1, end - top - (window.innerHeight - ceiling));
      setWalked(Math.min(Math.max(Math.floor(p * rows.length), 0), rows.length - 1));
    };
    const ask = () => { setOver(null); frame ||= requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  }, [rows.length]);

  const row = rows[at];
  return (
    <section className="pick wrap" id="races" aria-labelledby="pick-title">
      <div ref={stage} className="pick-stage">
        {row.circuit && (
          <svg key={row.round} className="circuit-line" viewBox="0 0 1000 1000" role="img" aria-label={`The circuit in ${row.place} from above`}>
            <path d={row.circuit} pathLength={1} />
          </svg>
        )}
      </div>
      <div ref={box} className="pick-list">
        <h2 id="pick-title" className="card-title">Pick a race</h2>
        <ol ref={list}>
          {rows.map((r, i) => (
            <li key={r.round} className={i === at ? "on" : undefined} onPointerMove={(e) => { if (e.pointerType === "mouse" && over !== i) setOver(i); }} onFocus={() => setOver(i)}>
              {r.watch ? <a className="place" href={`/${r.watch}/replay`} aria-label={`Watch the ${r.race}`}>{r.place}</a> : <span className="place">{r.place}</span>}
              <p>
                <span className="num">{r.date}</span> {r.line}
                {r.story && <a href={r.story} aria-label={`Read the story of the ${r.race}`}>Read the story</a>}
                {r.video && <a href={r.video} target="_blank" rel="noreferrer" aria-label={`Official highlights of the ${r.race}, on YouTube`}>Official highlights</a>}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
