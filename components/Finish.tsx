"use client";
import { bigCar, teamStyle } from "@/lib/livery";
import { useProgress } from "@/lib/useProgress";

/** How far a car travels in a second, in hundredths of the screen's width. */
const PACE = 42;

/** The end of one race: scrolling is time, and each car crosses the line as long after the winner as it really did. */
export function Finish({ place, laps, href, cars }: { place: string; laps: number; href: string; cars: { code: string; surname: string; team: string; gap: number }[] }) {
  const [ref, p] = useProgress<HTMLElement>();
  const last = cars.at(-1)!.gap, now = -0.25 + p * (last + 0.35);
  return (
    <section className="finish" ref={ref} aria-labelledby="finish-title">
      <div className="finish-stage">
        <div className="finish-top">
          <h2 className="heading" id="finish-title">{["No", "One", "Two", "Three", "Four", "Five", "Six"][cars.length]} cars<br />in {last.toFixed(1)} seconds</h2>
          <div>
            <p>{place}, after {laps} laps. Scroll to bring them over the finish line. The gaps between the cars are the real ones.</p>
            <a href={href}>Watch the race</a>
          </div>
        </div>
        <ol className="finish-lanes">
          {cars.map((c) => (
            <li key={c.code} className={now >= c.gap ? "in" : undefined} style={teamStyle(c.team)}>
              <b>{c.surname}</b><span className="num">{c.gap ? `+${c.gap.toFixed(1)} seconds` : "Winner"}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bigCar(c.team)} alt="" width={1174} height={419} style={{ transform: `translate(calc(-100% + ${((now - c.gap) * PACE).toFixed(2)}vw), -50%)` }} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
