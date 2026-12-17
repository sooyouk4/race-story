"use client";
import { useEffect, useRef } from "react";
import { teamStyle } from "@/lib/livery";

export type RaceRow = { slug: string; place: string; race: string; date: string; team: string; winner: string; circuit: string };

/** Every race of the season as its circuit. The one pointed at comes up in the winner's colour and draws one lap.
 *  A finger does not point, so on a touch screen it is whatever lies in the middle of the screen. */
export function Races({ title, rows }: { title: string; rows: RaceRow[] }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches) return;
    const on = new IntersectionObserver((all) => all.forEach((e) => e.target.classList.toggle("up", e.isIntersecting)), { rootMargin: "-50% 0px -50% 0px" });
    for (const li of list.current!.children) on.observe(li);
    return () => on.disconnect();
  }, []);
  return (
    <section className="races" id="races" aria-labelledby="races-title">
      <h2 id="races-title" className="heading">{title}</h2>
      <ol ref={list}>
        {rows.map((r) => (
          <li key={r.slug} style={teamStyle(r.team)}>
            <a href={`/${r.slug}/result`} aria-label={`${r.race}, ${r.date}, won by ${r.winner}`}>
              <h3 className="card-title">{r.place}</h3>
              <svg viewBox="0 0 1000 1000" aria-hidden><path d={r.circuit} pathLength={1} /></svg>
              <p><span>{r.winner}</span><span>{r.date}</span></p>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
