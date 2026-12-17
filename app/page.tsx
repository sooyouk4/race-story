import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Season } from "@/components/Season";
import { Still } from "@/components/Still";
import { ordinal } from "@/lib/race";
import { listed } from "@/races";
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

export default function Home() {
  return (
    <>
      <Nav chapters={[]} />
      <main id="top">
        <section className="front wrap">
          <div className="front-head">
            <h1 className="display">Race Story</h1>
            <div className="front-intro">
              <p>{description}</p>
              <div className="front-acts">
                <a className="btn" href="#races">Pick a race</a>
                <a className="btn plain" href={`/${latest.slug}`}>Read the latest story</a>
              </div>
            </div>
          </div>
          <div className="front-chart">
            <h2 className="card-title">Where each {season.year} winner started</h2>
            <p className="quiet">
              {front} of {season.races.length} winners started first or second. In {far.place}, {far.surname} started {ordinal(far.grid)}, and still won.
            </p>
          </div>
          <Season races={season.races} cars={season.cars} links={links} named={listed.map((s) => s.data.meta.date)} />
        </section>
        <Still pic={latest.card.pic} title={latest.card.title} text={latest.card.text} link={{ href: `/${latest.slug}`, label: "Read the story" }} />
        <section className="wrap block" id="races">
          <h2 className="heading" style={{ marginBottom: 48 }}>Every race</h2>
          <ol className="races">
            {rows.filter((r) => r.watch || r.told).map((r) => (
              <li key={r.round}>
                <span className="num">{day(r.date)}</span>
                <span>{r.race}</span>
                <div>
                  <h3 className="card-title">{r.told ? r.told.card.title : `${r.surname} ${r.grid === 1 ? "starts first and wins" : `wins from ${ordinal(r.grid)}`}`}</h3>
                  {r.told && <p>{r.told.card.text}</p>}
                  <div className="races-acts">
                    {r.watch && <a href={`/${r.watch.slug}/replay`} aria-label={`Watch the ${r.race}`}>Watch the race</a>}
                    {r.told && <a href={`/${r.told.slug}`} aria-label={`Read the story of the ${r.race}`}>Read the story</a>}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
