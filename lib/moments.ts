/** The moments that decided one driver's race, worked out from the running order, the tyre stops and the stoppages.
 *  Works for any driver in any race. Every sentence only says what the record shows: who got ahead of whom, and whether
 *  one of the two was changing tyres or had gone out. */

import { type Race, ordinal } from "./race";
import type { Replay } from "./replay";

export type Moment = { t: number; lap: number; text: string; kind: "start" | "stop" | "red" | "up" | "down" | "out" | "end" };

/** One car getting ahead of another. `why`: on track, or because the other one stopped for tyres or went out. */
type Swap = { t: number; lap: number; who: string; up: boolean; why: "track" | "stop" | "back" | "out" };

const list = (names: string[]) => (names.length < 2 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const cars = (names: string[]) => (names.length > 3 ? `${names.length} cars` : list(names));

export function momentsOf(race: Race, data: Replay, me: string): Moment[] {
  const { driver, surname } = race;
  const d = driver(me), gone = data.out[me] ?? Infinity;
  const ends = data.ends[me].filter((e): e is number => e != null && e <= gone);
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

  // Every place a sentence states is the place at the end of a lap, counted among the cars still racing.
  // Lap one is the official order: the live order can be seconds late while everyone is close.
  // A car that never finished a lap is in no official order, so it is in none here
  const running = (t: number) => data.orderAt(t).filter((c) => c === me || (!data.isOut(c, t) && driver(c).laps > 0));
  const orders = checks.map((t) => running(t));
  if (checks[0] === ends[0] && d.pos[0] != null) {
    const known = orders[0].filter((c) => driver(c).pos[0] != null).sort((x, y) => driver(x).pos[0]! - driver(y).pos[0]!);
    let n = 0; orders[0] = orders[0].map((c) => (driver(c).pos[0] != null ? known[n++] : c));
  }
  const place = (i: number) => orders[i].indexOf(me) + 1;
  /** The laps a stop of mine covers, as indexes of `checks`: everything that changes in them is told by the stop. */
  const mine = (i: number) => data.stops[me].findIndex(([, from, to]) => from - 3 < checks[i] && (to ?? from + 60) + 25 > checks[i - 1]);

  let swaps: Swap[] = [];
  for (let i = 1; i < checks.length; i++) {
    const a = checks[i - 1], b = checks[i];
    if (breaks.some((k) => k.from === a) || mine(i) >= 0) continue;
    const before = orders[i - 1], after = orders[i], was = before.indexOf(me), is = after.indexOf(me);
    for (const who of before) {
      if (who === me) continue;
      const gone2 = !after.includes(who), up = before.indexOf(who) < was;
      if (gone2 ? !up : up === after.indexOf(who) < is) continue;
      // At the end the timing already counts penalties: only who crossed the line ahead is a pass
      const mineEnd = d.pos[ends.length - 1], theirEnd = driver(who).finish ? driver(who).pos.at(-1) : null;
      if (d.finish && b === last && mineEnd && theirEnd && theirEnd > mineEnd !== up) continue;
      if (b + 60 > gone && !up) continue; // rolling to a stop: the retirement says it
      const theirs = stopped(who, a, b), left = gone2 || data.isOut(who, b + 60);
      // When it happened: the first moment after which it stayed that way until the lap ended
      let t = b;
      for (let k = data.order.length - 1; k >= 0; k--) {
        const [at, order] = data.order[k];
        if (at > b) continue;
        if (at < a) break;
        if (order.indexOf(data.codes.indexOf(who)) > order.indexOf(data.codes.indexOf(me)) !== up) break;
        t = at;
      }
      swaps.push({ t, lap: lapAt(t - 0.5), who, up, why: left && up ? "out" : theirs ? (up ? "stop" : "back") : "track" });
    }
  }
  swaps.sort((x, y) => x.t - y.t);

  const out: Moment[] = [];
  /** How many places each moment moves the driver, or the place it leaves them in. */
  const moved = new Map<Moment, { by?: number; from?: number; to?: number }>();
  const say = (m: Moment, how: { by?: number; from?: number; to?: number }) => { out.push(m); moved.set(m, how); };
  if (ends.length && !inBreak(ends[0])) say({ t: 0, lap: 1, kind: "start", text: "" }, { to: place(0) });
  else out.push({ t: 0, lap: 1, kind: "start", text: `Starts ${ordinal(d.grid)}` });

  for (const b of breaks) {
    const lap = lapAt(b.from), next = tyre(data.lapsDone(me, b.to) + 1) ?? tyre(lap + 1), old = tyre(Math.max(1, lap - 1));
    const swapT = next && old && next !== old && called(next.tyre);
    say({ t: b.from, lap, kind: "red", text: `The race is stopped${swapT ? `. Puts on ${swapT} tyres while waiting` : ""}. ` }, { to: running(b.to).indexOf(me) + 1 });
  }

  data.stops[me].forEach(([lap, from, to], n) => {
    if (to == null || from >= gone || inBreak(from)) return;
    const laps = checks.flatMap((_, i) => (i && mine(i) === n && !breaks.some((k) => k.from === checks[i - 1]) ? [i] : [])), next = d.stints.find((s) => s.from === lap + 1);
    const slow = data.flags.some((f) => (f.kind === "vsc" || f.kind === "sc") && f.from <= from && from < f.to);
    const what = next ? `Stops for ${called(next.tyre) ? `${called(next.tyre)} tyres` : "new tyres"}` : "Drives through the pits";
    const m: Moment = { t: from, lap, kind: "stop", text: `${what}${slow ? " while everyone must slow down" : ""}` };
    if (laps.length) say(m, { from: place(laps[0] - 1), to: place(laps.at(-1)!) }); else out.push(m);
  });

  // Two cars trading places back within two laps cancel out, and so does a car that stops and comes out still ahead,
  // but only with nothing else in between: every place told has to follow from the one before
  const walls = out.map((m) => m.t), between = (x: number, y: number) => walls.some((w) => w > x && w < y);
  const kept: Swap[] = [];
  for (const s of swaps) {
    const k = kept.at(-1), pits = (w: string) => w === "stop" || w === "back";
    if (k && k.who === s.who && k.up !== s.up && !between(k.t, s.t) && ((k.why === "track" && s.why === "track" && s.lap - k.lap <= 2) || (pits(k.why) && pits(s.why)))) kept.pop();
    else kept.push(s);
  }
  swaps = kept;

  // Swaps of one kind on laps next to each other are one moment, unless something else came between them
  const groups: Swap[][] = [];
  for (let i = 0; i < swaps.length;) {
    let j = i + 1;
    while (j < swaps.length && swaps[j].up === swaps[i].up && swaps[j].why === swaps[i].why && swaps[j].lap - swaps[j - 1].lap <= 1 && !between(swaps[i].t, swaps[j].t)) j++;
    const g = swaps.slice(i, j), k = groups.at(-1), same = (x: Swap[], y: Swap[]) => x.length === y.length && x.every((v) => y.some((w) => w.who === v.who));
    // The same cars trading places back at once is the timing, not a pass
    if (k && k[0].why === "track" && g[0].why === "track" && k[0].up !== g[0].up && g[0].lap - k.at(-1)!.lap <= 2 && same(k, g) && !between(k[0].t, g[0].t)) groups.pop();
    else groups.push(g);
    i = j;
  }
  for (const g of groups) {
    const s = g[0], names = g.map((x) => surname(x.who)), who = cars(names), many = names.length > 1;
    const text = s.why === "track" ? (s.up ? `Passes ${who}, now ` : `Is passed by ${who}, now `)
      : s.why === "back" ? `${who} ${many ? "come" : "comes"} out of the pits ahead, now `
      : `Moves up to # as ${who} ${s.why === "stop" ? (many ? "stop for tyres" : "stops for tyres") : many ? "go out" : "goes out"}`;
    say({ t: s.t, lap: s.lap, kind: s.up ? "up" : "down", text }, { by: s.up ? -names.length : names.length });
  }

  if (gone < Infinity) out.push({ t: gone, lap: lapAt(gone - 1), kind: "out", text: d.finish ? `Stops, and is out of the race. So late that it still counts as finishing ${ordinal(d.finish)}` : "Stops, and is out of the race" });
  else if (d.finish) {
    const n = d.grid - d.finish, by = Math.abs(n), line = d.pos.at(-1);
    const after = d.added ? `A penalty adds ${d.added} seconds, so finishes` : d.laps < d.pos.length ? `Only ${d.laps} laps are counted, so finishes` : line && line > d.finish ? "Others get penalties, so finishes" : "After the officials' decisions, finishes";
    out.push({ t: ends.at(-1)!, lap: d.laps, kind: "end", text: `${line && line !== d.finish ? `Crosses the line ${ordinal(line)}. ${after}` : "Finishes"} ${ordinal(d.finish)}, ${n ? `${by} ${by > 1 ? "places" : "place"} ${n > 0 ? "higher" : "lower"} than at the start` : "the same place as at the start"}` });
  }
  // The places, one after the other
  out.sort((a, b) => a.t - b.t);
  let at = 0;
  for (const m of out) {
    const how = moved.get(m);
    // Not every change on the last lap is a pass that can be named: then the place at the line is said outright
    if (m.kind === "end" && at && d.pos.at(-1) && d.pos.at(-1) !== at && m.text.startsWith("Finishes")) m.text = `Crosses the line ${ordinal(d.pos.at(-1)!)}. ${m.text}`;
    if (!how) continue;
    if (m.kind === "start") { at = how.to!; m.text = at === d.grid ? `Starts ${ordinal(d.grid)}, and is still ${ordinal(at)} after the first lap` : `Starts ${ordinal(d.grid)}, and is ${ordinal(at)} after the first lap`; }
    else if (m.kind === "red") { at = how.to!; m.text += `${ordinal(at)} when it starts again`; }
    else if (m.kind === "stop") { m.text += how.from === how.to ? `. Keeps ${ordinal(how.to!)}` : `. Goes from ${ordinal(how.from!)} to ${ordinal(how.to!)}`; at = how.to!; }
    else { at += how.by!; m.text = m.text.includes("#") ? m.text.replace("#", ordinal(at)) : m.text + ordinal(at); }
  }
  return out;
}
