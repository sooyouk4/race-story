/** The moments that decided one driver's race, worked out from the running order, the tyre stops and the stoppages.
 *  Works for any driver in any race. Every sentence only says what the record shows: who got ahead of whom, and whether
 *  one of the two was changing tyres or had gone out. */

import { type Race, ordinal } from "./race";
import type { Replay } from "./replay";

export type Moment = { t: number; lap: number; text: string; kind: "start" | "stop" | "red" | "up" | "down" | "out" | "end" };

/** One car getting ahead of another. `why`: on track, or because the other one stopped for tyres or went out. */
type Swap = { t: number; lap: number; who: string; up: boolean; why: "track" | "stop" | "out" };

const list = (names: string[]) => (names.length < 2 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const cars = (names: string[]) => (names.length > 3 ? `${names.length} cars` : list(names));

export function momentsOf(race: Race, data: Replay, me: string): Moment[] {
  const { driver, surname } = race;
  const d = driver(me), gone = data.out[me] ?? Infinity;
  const ends = data.ends[me].filter((e): e is number => e != null && e <= gone);
  const placeAt = (t: number, who = me) => data.orderAt(t).indexOf(who) + 1;
  const lapAt = (t: number) => Math.min(data.lapsDone(me, t) + 1, d.finish ? d.laps : Infinity);
  const tyre = (lap: number) => d.stints.find((s) => s.from <= lap && lap <= s.to);
  const called = (t?: string | null) => (t ? t.charAt(0) + t.slice(1).toLowerCase() : null);

  // A stop of the race, from the red flag to the cars racing again. Places taken in between are not passes
  const breaks = data.flags.filter((f) => f.kind === "red").map((f) => ({ from: f.from, to: data.flags.find((g) => g.kind === "restart" && Math.abs(g.from - f.to) < 1)?.to ?? f.to })).filter((b) => b.from < gone);
  const inBreak = (t: number) => breaks.some((b) => b.from <= t && t < b.to);
  const last = Math.min(gone, ends.at(-1) ?? gone);
  const checks = [...ends.filter((e) => !inBreak(e)), ...breaks.flatMap((b) => [b.from, b.to])].filter((t) => t <= last || t === gone).sort((a, b) => a - b);

  /** In the pits, or only just out again, some time between a and b. */
  const stopped = (code: string, a: number, b: number) => data.stops[code].some(([, from, to]) => from - 3 < b && (to ?? from + 60) + 25 > a);

  let swaps: Swap[] = [];
  for (let i = 1; i < checks.length; i++) {
    const a = checks[i - 1], b = checks[i];
    if (breaks.some((k) => k.from === a)) continue;
    const before = data.orderAt(a), after = data.orderAt(b), was = before.indexOf(me), is = after.indexOf(me);
    for (const who of data.codes) {
      if (who === me || before.indexOf(who) < was === after.indexOf(who) < is) continue;
      // At the end the timing already counts penalties: only who crossed the line ahead is a pass
      const mineEnd = d.pos[ends.length - 1], theirEnd = driver(who).finish ? driver(who).pos.at(-1) : null;
      if (d.finish && b === last && mineEnd && theirEnd && theirEnd > mineEnd !== after.indexOf(who) > is) continue;
      if (b + 60 > gone && after.indexOf(who) < is) continue; // rolling to a stop: the retirement says it
      // A car that never finished a lap is not in the official places after lap one, so that place already counts it
      if (driver(who).pos[0] == null && d.pos[0] != null) continue;
      const up = after.indexOf(who) > is;
      const mine = stopped(me, a, b), theirs = stopped(who, a, b);
      // A car that comes to rest within the next minute was already in trouble: nobody passed it
      const left = data.isOut(who, b + 60);
      if (left && data.isOut(who, a) && !up) continue;
      if (!left && (mine || (theirs && !up))) continue; // told by the driver's own stop, or the timing catching up with the other's
      // When it happened: the first moment after which it stayed that way until the lap ended
      let t = b;
      for (let k = data.order.length - 1; k >= 0; k--) {
        const [at, order] = data.order[k];
        if (at > b) continue;
        if (at < a) break;
        if (order.indexOf(data.codes.indexOf(who)) > order.indexOf(data.codes.indexOf(me)) !== up) break;
        t = at;
      }
      // The live timing can be seconds late at the end of lap one, when everyone is close: the official places say who was already ahead
      const mine1 = d.pos[0], their1 = driver(who).pos[0];
      if (a === ends[0] && t - a < 15 && mine1 && their1 && mine1 < their1 === up) continue;
      swaps.push({ t, lap: lapAt(t - 0.5), who, up, why: left && up ? "out" : theirs ? "stop" : "track" });
    }
  }
  swaps.sort((x, y) => x.t - y.t);

  // Two cars trading places back within two laps cancel out
  const kept: Swap[] = [];
  for (const s of swaps) {
    const i = kept.findLastIndex((k) => k.who === s.who && k.why === "track");
    if (s.why === "track" && i >= 0 && kept[i].up !== s.up && s.lap - kept[i].lap <= 2) kept.splice(i, 1);
    else kept.push(s);
  }
  swaps = kept;

  const out: Moment[] = [];
  if (ends.length && !inBreak(ends[0])) {
    // The official place: the live order still holds cars that stopped on the lap, and can be seconds late
    const p = d.pos[0] ?? placeAt(ends[0]);
    out.push({ t: 0, lap: 1, kind: "start", text: p === d.grid ? `Starts ${ordinal(d.grid)}, and is still ${ordinal(p)} after the first lap` : `Starts ${ordinal(d.grid)}, and is ${ordinal(p)} after the first lap` });
  } else out.push({ t: 0, lap: 1, kind: "start", text: `Starts ${ordinal(d.grid)}` });

  for (const b of breaks) {
    const lap = lapAt(b.from), next = tyre(data.lapsDone(me, b.to) + 1) ?? tyre(lap + 1), old = tyre(Math.max(1, lap - 1));
    const swapT = next && old && next !== old && called(next.tyre);
    out.push({ t: b.from, lap, kind: "red", text: `The race is stopped${swapT ? `. Puts on ${swapT} tyres while waiting` : ""}. ${ordinal(placeAt(b.to))} when it starts again` });
  }

  for (const [lap, from, to] of data.stops[me]) {
    if (to == null || from >= gone || inBreak(from)) continue;
    const a = placeAt(from - 2), b = placeAt(to + 10), next = d.stints.find((s) => s.from === lap + 1);
    const slow = data.flags.some((f) => (f.kind === "vsc" || f.kind === "sc") && f.from <= from && from < f.to);
    const what = next ? `Stops for ${called(next.tyre) ? `${called(next.tyre)} tyres` : "new tyres"}` : "Drives through the pits";
    out.push({ t: from, lap, kind: "stop", text: `${what}${slow ? " while everyone must slow down" : ""}. ${a === b ? `Keeps ${ordinal(a)}` : `Goes from ${ordinal(a)} to ${ordinal(b)}`}` });
  }

  // Swaps of one kind on laps next to each other are one moment, unless something else came between them
  const walls = out.map((m) => m.t);
  for (let i = 0; i < swaps.length;) {
    const s = swaps[i]; let j = i + 1;
    while (j < swaps.length && swaps[j].up === s.up && swaps[j].why === s.why && swaps[j].lap - swaps[j - 1].lap <= 1 && !walls.some((w) => w > s.t && w < swaps[j].t)) j++;
    const names = [...new Set(swaps.slice(i, j).map((x) => surname(x.who)))], who = cars(names), place = ordinal(placeAt(swaps[j - 1].t));
    const many = names.length > 1;
    const text = s.why === "track" ? (s.up ? `Passes ${who}, now ${place}` : `Is passed by ${who}, now ${place}`)
      : `Moves up to ${place} as ${who} ${s.why === "stop" ? (many ? "stop for tyres" : "stops for tyres") : many ? "go out" : "goes out"}`;
    out.push({ t: s.t, lap: s.lap, kind: s.up ? "up" : "down", text });
    i = j;
  }

  if (gone < Infinity) out.push({ t: gone, lap: lapAt(gone - 1), kind: "out", text: d.finish ? `Stops, and is out of the race. So late that it still counts as finishing ${ordinal(d.finish)}` : "Stops, and is out of the race" });
  else if (d.finish) {
    const n = d.grid - d.finish, by = Math.abs(n), line = d.pos.at(-1);
    const after = d.added ? `A penalty adds ${d.added} seconds, so finishes` : d.laps < d.pos.length ? `Only ${d.laps} laps are counted, so finishes` : line && line > d.finish ? "Others get penalties, so finishes" : "After the officials' decisions, finishes";
    out.push({ t: ends.at(-1)!, lap: d.laps, kind: "end", text: `${line && line !== d.finish ? `Crosses the line ${ordinal(line)}. ${after}` : "Finishes"} ${ordinal(d.finish)}, ${n ? `${by} ${by > 1 ? "places" : "place"} ${n > 0 ? "higher" : "lower"} than at the start` : "the same place as at the start"}` });
  }
  return out.sort((a, b) => a.t - b.t);
}
