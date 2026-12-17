/** The season as the pages list it: every race with its address, and every driver with theirs. Read on the server. */
import { ordinal } from "@/lib/race";
import type { Year } from "@/lib/season";
import { findWatch, watches, yearsOf } from "./replays";
import season from "./season-2026.json";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const day = (iso: string, short = false) => { const [, m, d] = iso.split("-").map(Number); return `${short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]} ${d}`; };

export const YEAR = season.year, CARS = season.cars;

/** Every race of the season, first to last. `watch` is missing for a race that cannot be watched again. */
export const seasonRaces = season.races.map((r) => ({ ...r, watch: watches.find((w) => w.data.meta.date === r.date) }));

const slugOf = (surname: string) => surname.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, "-");

const bestOf = ({ runs }: Year) => {
  const ends = runs.flatMap((r) => (r?.finish ? [r.finish] : [])), wins = ends.filter((f) => f === 1).length;
  return { wins, line: wins ? `Won ${wins} ${wins > 1 ? "races" : "race"} in ${YEAR}` : ends.length ? `Best finish in ${YEAR}: ${ordinal(Math.min(...ends))}` : `Finished no race in ${YEAR}` };
};

/** Everyone who raced, teammates side by side, the teams in the order of their best year: most wins first. */
export const seasonDrivers = (() => {
  const all = yearsOf(season.races.map((r) => r.date)).map((year) => ({ year, slug: slugOf(year.surname), name: year.name, surname: year.surname, team: year.runs.findLast((r) => r)!.team, ...bestOf(year) }));
  const teamWins = (team: string) => all.filter((d) => d.team === team).reduce((n, d) => n + d.wins, 0);
  return all.sort((a, b) => teamWins(b.team) - teamWins(a.team) || a.team.localeCompare(b.team) || b.wins - a.wins || a.surname.localeCompare(b.surname));
})();

/** The season driver for a name as one race writes it: accents come and go between races. */
export const driverNamed = (name: string) => seasonDrivers.find((d) => d.slug === slugOf(name.split(" ").slice(1).join(" ")))!;

export const findDriver = (slug: string) => seasonDrivers.find((d) => d.slug === slug);
export { findWatch };
