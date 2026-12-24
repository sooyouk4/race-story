"use client";
import { useEffect, useState } from "react";
import { bigCar, teamStyle } from "@/lib/livery";

export type DriverRow = { slug: string; name: string; surname: string; team: string; line: string };

/** Everyone who drove, in stripes of their team's colour. The one pointed at opens.
 *  Every stripe is as wide as the open one and lies on the one before it, so opening one only slides the others. */
export function Drivers({ title, text, rows, first }: { title: string; text: string; rows: DriverRow[]; first: number }) {
  const [open, setOpen] = useState(first);
  // Back from a driver's page: their stripe is the open one
  useEffect(() => {
    const i = rows.findIndex((d) => document.referrer === `${location.origin}/drivers/${d.slug}`);
    if (i >= 0) setOpen(i);
  }, [rows]);
  return (
    <section className="drivers" id="drivers" aria-labelledby="drivers-title">
      <div className="drivers-top"><h2 id="drivers-title">{title}</h2><p>{text}</p></div>
      <div className="drivers-box">
        <ol style={{ "--n": rows.length } as React.CSSProperties}>
          {rows.map((d, i) => (
            <li key={d.slug} className={i === open ? "team open" : "team"} style={{ ...teamStyle(d.team), "--i": i, "--after": i > open ? 1 : 0, "--letters": d.surname.length } as React.CSSProperties}>
              <a href={`/drivers/${d.slug}`} aria-label={`${d.name}. ${d.line}. See the season.`}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(i); }}
                onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOpen(i); }}
                // The first tap opens the stripe, the next one follows it
                onClick={(e) => { if (i !== open) { e.preventDefault(); setOpen(i); } }}>
                <span className="drivers-name" aria-hidden>{d.surname}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bigCar(d.team)} alt="" width={1174} height={419} loading="lazy" draggable={false} />
                <span className="drivers-open" aria-hidden>
                  <b><i>{d.name.slice(0, -d.surname.length)}</i>{d.surname}</b>
                  <span>{d.line}</span>
                  <span className="btn">See the season</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
