import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Opening } from "@/components/Opening";
import { type RaceRow, Races } from "@/components/Races";
import { Season } from "@/components/Season";
import { Still } from "@/components/Still";
import { ordinal } from "@/lib/race";
import { circuitLine } from "@/lib/story";
import { listed } from "@/races";
import { highlights } from "@/races/highlights";
import { watches } from "@/races/replays";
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
const day = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

// What the season chart says, read from the season so it stays true as races are added
const front = season.races.filter((r) => r.grid <= 2).length;
const far = season.races.reduce((a, r) => (r.grid > a.grid ? r : a));
/** Every race of the season, newest first, with its story and its replay where there is one. */
const rows = season.races.map((r) => ({ ...r, watch: watches.find((w) => w.data.meta.date === r.date), told: listed.find((s) => s.data.meta.date === r.date)?.story })).reverse();
const links = Object.fromEntries(rows.flatMap((r) => (r.watch ? [[r.date, `/${r.watch.slug}/replay`]] : [])));

const races: RaceRow[] = rows.filter((r) => r.watch || r.told).map((r) => ({
  round: r.round, place: r.place, race: r.race, date: day(r.date).replace(/ \d+$/, ""), line: `${r.surname} ${r.grid === 1 ? "starts first and wins" : `starts ${ordinal(r.grid)} and wins`}.`,
  watch: r.watch?.slug, story: r.told && `/${r.told.slug}`, video: highlights(r.date), circuit: r.watch && circuitLine(r.watch.data.track.outline),
}));

export default function Home() {
  return (
    <>
      <Nav chapters={[]} late />
      <main id="top">
        <Opening text={description}><a className="btn" href="#races">Pick a race</a></Opening>
        <Races rows={races} />
        <Still pic={latest.card.pic} title={latest.card.title} text={latest.card.text} link={{ href: `/${latest.slug}`, label: "Read the story" }} />
        <section className="front wrap">
          <div className="front-chart">
            <h2 className="heading">Where each {season.year} winner started</h2>
            <p className="quiet">
              {front} of {season.races.length} winners started first or second. In {far.place}, {far.surname} started {ordinal(far.grid)}, and still won.
            </p>
          </div>
          <Season races={season.races} cars={season.cars} links={links} named={listed.map((s) => s.data.meta.date)} />
        </section>
      </main>
      <Footer />
    </>
  );
}
