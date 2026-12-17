/** One driver's race in a title and a few short sentences, from their place at the end of every lap. Only what the record shows. */
import { ordinal } from "./race";

export type Told = { code: string; grid: number; finish: number | null; laps: number; pos: (number | null)[];
  /** Seconds the stewards added after the flag. */
  added: number;
  /** Still driving when the race ended. */
  running: boolean };

const some = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** `title` follows the driver's name. */
export function tell(d: Told, all: Told[], laps: number): { title: string; text: string } {
  const places = d.pos.slice(0, d.laps).flatMap((p, i) => (p ? [{ lap: i + 1, p }] : []));
  if (!places.length) return { title: "was out on the first lap", text: `Started ${ordinal(d.grid)} and did not finish a lap.` };

  const high = places.reduce((a, b) => (b.p < a.p ? b : a)), low = places.reduce((a, b) => (b.p > a.p ? b : a));
  const led = places.filter(({ p }) => p === 1).length, ends = [d.grid, ...(d.finish ? [d.finish] : [])];
  if (d.finish === 1 && led === laps) return { title: "led every lap", text: `Started ${ordinal(d.grid)}, and was first at the end of all ${laps} laps.` };

  const last = places.at(-1)!, during: string[] = [];
  const start = places[0].lap === 1 ? d.grid - places[0].p : 0;
  if (Math.abs(start) > 1) during.push(`${start > 0 ? "Gained" : "Lost"} ${Math.abs(start)} places on the first lap.`);
  if (led) during.push(d.finish === 1 ? `Led ${led} of ${laps} laps.` : `Led ${some(led, "lap")}.`);
  else if (high.lap > 1 && high.lap < last.lap && high.p <= Math.min(...ends) - 2) during.push(`Was as high as ${ordinal(high.p)} on lap ${high.lap}.`);
  if (low.lap > 1 && low.lap < last.lap && low.p >= Math.max(...ends) + 3) during.push(`Was down in ${ordinal(low.p)} on lap ${low.lap}.`);

  let end = "";
  if (!d.finish) end = d.running ? "Too few laps to count as a finish." : `Was ${ordinal(last.p)} on the last full lap.`;
  else if (!d.running) end = `Stopped after ${d.laps} of ${laps} laps. So late that it still counts as a finish.`;
  else if (last.lap === laps) {
    const ahead = all.some((o) => o.added && o.finish && o.finish > d.finish! && o.laps === laps && (o.pos[laps - 1] ?? 99) < last.p);
    if (d.added) end = d.finish > last.p ? `Crossed the line ${ordinal(last.p)}, but a ${d.added}-second penalty made it ${ordinal(d.finish)}.` : `A ${d.added}-second penalty did not cost a place.`;
    else if (d.finish < last.p) end = `Crossed the line ${ordinal(last.p)}, and moved up ${ahead ? "when others got penalties" : "in the official result"}.`;
    else if (d.finish > last.p) end = `Crossed the line ${ordinal(last.p)}, but is ${ordinal(d.finish)} in the official result.`;
  } else if (d.added) end = `Got a ${d.added}-second penalty.`;
  // Nothing decided it afterwards: the lap from which they kept the place they finished in
  if (!end && last.p === d.finish) {
    const from = (places.findLast(({ p }) => p !== d.finish)?.lap ?? 0) + 1, place = ordinal(d.finish);
    end = from === 1 ? `Was ${place} at the end of every lap.` : from >= last.lap ? `Took ${place} on the last lap.` : d.finish === 1 ? `Led from lap ${from} to the end.` : `Was ${place} from lap ${from} to the end.`;
  }

  const text = [...during.slice(0, 2), ...(end ? [end] : [])];
  if (!text.length) text.push(`Was ${ordinal(last.p)} at the end of lap ${last.lap}.`);

  const title = !d.finish ? (d.running ? `drove ${d.laps} of ${laps} laps` : `was out after ${some(d.laps, "lap")}`)
    : d.finish === 1 ? `started ${ordinal(d.grid)} and won`
    : d.finish === d.grid ? `started and finished ${ordinal(d.grid)}`
    : `went from ${ordinal(d.grid)} to ${ordinal(d.finish)}`;
  return { title, text: text.join(" ") };
}
