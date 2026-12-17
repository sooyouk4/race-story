"use client";
import { bigCar, teamStyle } from "@/lib/livery";
import { ordinal } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import type { Block } from "@/lib/story";

/** The two drivers the story is about. The story's driver is on the team's colour, which marks them from here on. */
export function Cast({ title, people }: Extract<Block, { type: "cast" }>) {
  const { driver, hero } = useRace();
  return (
    <section className="cast" aria-labelledby="cast-title">
      <h2 className="heading wrap" id="cast-title">{title}</h2>
      <div className="cast-two">
        {people.map(({ code, text }) => {
          const d = driver(code);
          return (
            <article key={code} className={code === hero ? "team" : undefined} style={code === hero ? teamStyle(d.team) : undefined}>
              <h3 className="display">{d.name}</h3>
              <p>{text}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bigCar(d.team)} alt="" width={1174} height={419} loading="lazy" />
              <p className="cast-start">Starts <b className="display num">{ordinal(d.grid)}</b></p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
