import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bar } from "@/components/Bar";
import { FinishRoad, say } from "@/components/FinishRoad";
import { Footer } from "@/components/Footer";
import { Order } from "@/components/Order";
import { highlights } from "@/races/highlights";
import { findWatch, watches } from "@/races/replays";
import { day, driverNamed, seasonRaces } from "@/races/season";

type Props = { params: Promise<{ race: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => watches.map((w) => ({ race: w.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, data: { meta, drivers } } = findWatch((await params).race)!;
  const title = `${meta.circuit} ${meta.year}`, description = `${drivers.find((d) => d.finish === 1)!.name} won the ${meta.year} ${meta.race}. Watch it again, following any driver.`;
  return { title, description, openGraph: { title, description, type: "website", siteName: "Race Story", url: `/${slug}/result` } };
}

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

/** One race: how far apart they finished, then where everyone started and finished. */
export default async function Page({ params }: Props) {
  const watch = findWatch((await params).race);
  if (!watch) notFound();
  const { slug, story, data: { meta, drivers } } = watch;
  const known = drivers.map((d) => { const who = driverNamed(d.name); return { ...d, surname: who.surname, slug: who.slug }; });
  const done = known.filter((d) => d.finish).sort((a, b) => a.finish! - b.finish!), out = known.filter((d) => !d.finish).sort((a, b) => b.laps - a.laps);
  const won = done[0], close = done.slice(0, 8).filter((d) => d.laps === meta.laps);
  const late = close.filter((d) => d.added);
  const climb = done.reduce((best, d) => (d.grid - d.finish! > best.grid - best.finish! ? d : best));
  const held = seasonRaces.filter((r) => r.watch), i = held.findIndex((r) => r.date === meta.date), next = held[(i + 1) % held.length];
  const video = highlights(meta.date);
  return (
    <>
      <Bar back={{ href: "/#races", label: "All races" }}><a href={`/${next.watch!.slug}/result`}>Next: {next.place}</a></Bar>
      <main id="top">
        <section className="race-end" aria-labelledby="result-title">
          <div className="race-end-top">
            <h1 className="display" id="result-title">{held[i].place}</h1>
            <div>
              <p>{won.surname} won by {say(close[1].time!)} seconds.</p>
              <div className="acts">
                {story && <a className="btn" href={`/${slug}`}>Read the story</a>}
                <a className={story ? "btn plain" : "btn"} href={`/${slug}/replay`}>Watch the race</a>
                {video && <a className="btn plain" href={video} target="_blank" rel="noreferrer">Official highlights</a>}
              </div>
            </div>
          </div>
          <FinishRoad cars={close.map((d, k) => ({ code: d.code, surname: d.surname, team: d.team, place: d.finish!, gap: k ? d.time! : 0 }))} />
          <div className="race-end-foot">
            <p>The space between the cars is the time between them at the finish.{late.length > 0 && ` Penalty time is included for ${list(late.map((d) => d.surname))}.`}</p>
            <p>{day(meta.date)}, {meta.laps} laps</p>
          </div>
        </section>
        <Order race={slug} laps={meta.laps} first={climb.code}
          rows={[...done, ...out].map(({ code, surname, slug, team, grid, finish, laps, pos, added, status }) => ({ code, surname, slug, team, grid, finish, laps, pos, added, running: status !== "Retired" }))} />
      </main>
      <Footer />
    </>
  );
}
