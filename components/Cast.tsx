"use client";
import { bigCar, teamStyle } from "@/lib/livery";
import { useRace } from "@/lib/RaceContext";
import type { Block } from "@/lib/story";

/** The two drivers the story is about, with one number each. Each is on their team's colour, but when they drive for
 *  the same team only the one the story follows is, because the colour marks them from here on. */
export function Cast({ people }: Extract<Block, { type: "cast" }>) {
  const { driver, hero } = useRace();
  const same = driver(people[0].code).team === driver(people[1].code).team;
  return (
    <section className="cast" aria-label="The two drivers">
      {people.map(({ code, number, text }) => {
        const { team, name } = driver(code), own = code === hero || !same;
        return (
          <article key={code} className={own ? "team" : undefined} style={own ? teamStyle(team) : undefined}>
            <div><h2 className="sub">{name}</h2><p>{text}</p></div>
            <b className="cast-number">{number}</b>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bigCar(team)} alt="" width={1174} height={419} loading="lazy" />
          </article>
        );
      })}
    </section>
  );
}
