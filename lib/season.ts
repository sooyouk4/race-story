import { ordinal } from "./race";

/** One driver's year: for every race of the season where they started and finished, or null where they did not race. A finish of null is a race they did not finish. */
export type Run = { grid: number; finish: number | null; team: string };
export type Year = { code: string; name: string; surname: string; runs: (Run | null)[] };

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const count = (n: number) => `${n} ${n === 1 ? "race" : "races"}`;

/** The race in which they came furthest forward, if they ever did. */
export function climb({ runs }: Year) {
  let best = -1, most = 0;
  runs.forEach((r, i) => { if (r?.finish && r.grid - r.finish > most) { most = r.grid - r.finish; best = i; } });
  return best;
}

/** The year in two or three sentences. */
export function sumUp(year: Year, places: string[]) {
  const { runs } = year, ran = runs.filter((r) => r !== null), ends = ran.flatMap((r) => (r.finish ? [r.finish] : []));
  const wins = ends.filter((f) => f === 1).length, three = ends.filter((f) => f <= 3).length, out = ran.length - ends.length;
  const said: string[] = [];
  if (wins) said.push(`Won ${wins} of ${count(ran.length)}${three > wins ? `, and finished in the top three ${times(three)}` : ""}.`);
  else if (ends.length) {
    const best = Math.min(...ends), where = places[runs.findIndex((r) => r?.finish === best)], again = ends.filter((f) => f === best).length;
    said.push(`Best finish in ${count(ran.length)}: ${ordinal(best)}, ${again > 1 ? times(again) : `in ${where}`}.`);
  }
  const far = climb(year);
  if (far >= 0) said.push(`Gained the most places in ${places[far]}, from ${ordinal(runs[far]!.grid)} to ${ordinal(runs[far]!.finish!)}.`);
  if (out) said.push(`Did not finish ${count(out)}.`);
  return said.join(" ");
}
