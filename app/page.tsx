import type { Metadata } from "next";
import "./home.css";
import { Drivers } from "@/components/Drivers";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Opening } from "@/components/Opening";
import { type RaceRow, Races } from "@/components/Races";
import { Latest } from "@/components/Latest";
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

/** The first three, with the winner's race time and the seconds the others were behind. */
const podiumOf = (all: { code: string; name: string; team: string; finish: number | null; time: number | null }[]) =>
  all.filter((d) => d.finish && d.finish <= 3).sort((a, b) => a.finish! - b.finish!).map((d) => ({
    code: d.code, name: d.name.split(" ").slice(1).join(" "), team: d.team,
    time: d.time == null ? "" : d.finish === 1 ? clock(d.time) : `+${d.time.toFixed(3)}`,
  }));
const clock = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${(s % 60).toFixed(3).padStart(6, "0")}`;

const races: RaceRow[] = seasonRaces.flatMap((r, i) => (r.watch ? [{
  slug: r.watch.slug, place: r.place, race: r.race, date: day(r.date, true), round: i + 1, team: r.team, winner: r.surname, podium: podiumOf(r.watch.data.drivers), circuit: circuitLine(r.watch.data.track.outline),
}] : [])).reverse();
const stories = listed.map(({ story, data }) => ({
  slug: story.slug, title: story.card.title, team: data.drivers.find((d) => d.code === story.hero)!.team, place: seasonRaces.find((r) => r.date === data.meta.date)!.place,
}));
const drivers = seasonDrivers.map(({ slug, name, surname, team, line }) => ({ slug, name, surname, team, line }));
const most = seasonDrivers.reduce((a, d, i) => (d.wins > seasonDrivers[a].wins ? i : a), 0);

export default function Home() {
  return (
    <div className="home">
      <Nav chapters={[["stories", "Stories"], ["races", "Races"], ["drivers", "Drivers"]]} few />
      <main id="top">
        <Opening title={["Every lap", `of ${YEAR}`]} below={<Latest row={races[0]} />} text="Pick any driver in any race, and watch how they got to the finish"><a className="btn" href={`/${races[0].slug}/replay?driver=${races[0].podium[0].code}`}>Replay the latest race</a><a className="btn plain" href="#races">Pick a race</a></Opening>
        <Stories title={`${stories.length} races, told lap by lap`} rows={stories} />
        <Races title={`All ${races.length} races`} rows={races} />
        <Drivers title={`The ${drivers.length} drivers`} text="Open one to see their season" rows={drivers} first={most} />
      </main>
      <Footer />
    </div>
  );
}
