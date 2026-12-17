import type { Metadata } from "next";
import { Finish } from "@/components/Finish";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Opening } from "@/components/Opening";
import { type RaceRow, Races } from "@/components/Races";
import { Season } from "@/components/Season";
import { Stories } from "@/components/Stories";
import { ordinal } from "@/lib/race";
import { circuitLine } from "@/lib/story";
import { listed } from "@/races";
import { highlights } from "@/races/highlights";
import { findWatch, watches, yearsOf } from "@/races/replays";
import season from "@/races/season-2026.json";

const title = "Race Story";
const description = "Pick a Formula 1 race, pick a driver, and see why they finished where they did.";
const latest = listed[0].story;
const images = latest.share ? [{ url: latest.share.src, width: 1200, height: 630, alt: latest.share.alt }] : undefined;

export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: "website", siteName: title, url: "/", images },
  twitter: { card: "summary_large_image", title, description, images },
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}`; };

// What the season chart says, read from the season so it stays true as races are added
const front = season.races.filter((r) => r.grid <= 2).length;
const far = season.races.reduce((a, r) => (r.grid > a.grid ? r : a));
/** Every race of the season, newest first, with its story and its replay where there is one. */
const rows = season.races.map((r) => ({ ...r, watch: watches.find((w) => w.data.meta.date === r.date), told: listed.find((s) => s.data.meta.date === r.date)?.story })).reverse();
const links = Object.fromEntries(rows.flatMap((r) => (r.watch ? [[r.date, `/${r.watch.slug}/replay`]] : [])));
const years = yearsOf(season.races.map((r) => r.date));

const races: RaceRow[] = rows.filter((r) => r.watch || r.told).map((r) => ({
  round: r.round, place: r.place, race: r.race, date: day(r.date), team: r.team, winner: r.surname, line: `won from ${ordinal(r.grid)}`,
  watch: r.watch?.slug, story: r.told && `/${r.told.slug}`, video: highlights(r.date), circuit: r.watch && circuitLine(r.watch.data.track.outline),
}));

// The race I filmed for the opening ends with five cars close together
const vegas = findWatch("2026-las-vegas")!;
const close = vegas.data.drivers.slice(0, 5).map((d, i) => ({ code: d.code, surname: d.name.split(" ").slice(1).join(" "), team: d.team, gap: i ? d.time! : 0 }));

export default function Home() {
  return (
    <>
      <Nav chapters={[["races", "Races"], ["season", "Drivers"]]} few />
      <main id="top">
        <Opening title={["Every lap", `of ${season.year}`]} text="Pick a Formula 1 race, follow any driver, and see how they got to the finish."><a className="btn" href="#races">Pick a race</a></Opening>
        <Finish place={vegas.data.meta.circuit} laps={vegas.data.meta.laps} href={`/${vegas.slug}/replay`} cars={close} />
        <Races title={`All ${races.length} races of ${season.year}`} rows={races} />
        <Stories rows={listed.map(({ story, data }) => ({ slug: story.slug, place: data.meta.circuit, title: story.card.title, text: story.card.text, team: data.drivers.find((d) => d.code === story.hero)!.team }))} />
        <Season title={`Where each ${season.year} winner started`}
          text={`${front} of ${season.races.length} winners started first or second. In ${far.place}, ${far.surname} started ${ordinal(far.grid)}, and still won.`}
          races={season.races} cars={season.cars} links={links} named={listed.map((s) => s.data.meta.date)} years={years} />
      </main>
      <Footer />
    </>
  );
}
