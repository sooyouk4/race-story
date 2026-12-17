import type { Metadata } from "next";
import { Drivers } from "@/components/Drivers";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Opening } from "@/components/Opening";
import { type RaceRow, Races } from "@/components/Races";
import { Stories } from "@/components/Stories";
import { circuitLine } from "@/lib/story";
import { listed } from "@/races";
import { YEAR, day, seasonDrivers, seasonRaces } from "@/races/season";

const title = "Race Story";
const description = "Pick a Formula 1 race, pick a driver, and see why they finished where they did.";
const latest = listed[0].story;
const images = latest.share ? [{ url: latest.share.src, width: 1200, height: 630, alt: latest.share.alt }] : undefined;

export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: "website", siteName: title, url: "/", images },
  twitter: { card: "summary_large_image", title, description, images },
};

const races: RaceRow[] = seasonRaces.flatMap((r) => (r.watch ? [{
  slug: r.watch.slug, place: r.place, race: r.race, date: day(r.date, true), team: r.team, winner: r.surname, circuit: circuitLine(r.watch.data.track.outline),
}] : [])).reverse();
const stories = listed.map(({ story, data }) => ({
  slug: story.slug, title: story.card.title, team: data.drivers.find((d) => d.code === story.hero)!.team, place: seasonRaces.find((r) => r.date === data.meta.date)!.place,
}));
const drivers = seasonDrivers.map(({ slug, name, surname, team, line }) => ({ slug, name, surname, team, line }));
const most = seasonDrivers.reduce((a, d, i) => (d.wins > seasonDrivers[a].wins ? i : a), 0);

export default function Home() {
  return (
    <>
      <Nav chapters={[["stories", "Stories"], ["races", "Races"], ["drivers", "Drivers"]]} few />
      <main id="top">
        <Opening title={["Every lap", `of ${YEAR}`]} text="Pick a race, follow any driver, and see how they got to the finish."><a className="btn" href="#races">Pick a race</a></Opening>
        <Stories title="Start with a story" rows={stories} />
        <Races title={`All ${races.length} races`} rows={races} />
        <Drivers title="Follow a driver" text="See every result of their season." rows={drivers} first={most} />
      </main>
      <Footer />
    </>
  );
}
