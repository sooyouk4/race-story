// Runs the page's own code and compares every sentence with the official place at the end of each lap (race.json).
// Run: node data/check_moments.mjs 2026-monza [--print]
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, next) => next(s.startsWith("./") && !/\.\w+$/.test(s) ? `${s}.ts` : s, c) });
const root = new URL("..", import.meta.url), slug = process.argv[2], file = (p) => readFileSync(new URL(p, root));
const { makeRace, pageData } = await import(new URL("lib/race.ts", root)), { loadReplay } = await import(new URL("lib/replay.ts", root)), { momentsOf } = await import(new URL("lib/moments.ts", root));
globalThis.fetch = async () => new Response(file(`public/races/${slug}/replay.bin`));
const race = makeRace(pageData(JSON.parse(file(`races/${slug}/race.json`)))), data = await loadReplay(slug);
const code = Object.fromEntries(race.drivers.map((d) => [race.surname(d.code), d.code]));
const pos = (c, lap) => race.driver(c).pos[lap - 1] ?? null;
let passes = 0, stops = 0, total = 0; const fails = [];
for (const d of race.drivers) {
  const all = momentsOf(race, data, d.code); total += all.length;
  if (process.argv[3]) { console.log(`\n${d.name}, ${d.grid} to ${d.finish ?? "out"}`); for (const m of all) console.log(`  ${String(m.lap).padStart(2)} ${m.t.toFixed(0).padStart(5)} ${m.text}`); }
  all.forEach((m, i) => {
    if (i && m.t < all[i - 1].t) fails.push(`${d.code}: out of order`);
    const track = m.text.match(/^(Passes|Is passed by) (.+), now/);
    if (track && !/\d+ cars/.test(track[2])) for (const name of track[2].split(/, | and /)) {
      const who = code[name], up = track[1] === "Passes"; passes++;
      // The moment may be a run of laps: ahead on some lap from here on, and the other way round before it
      const ahead = (lap) => { const a = pos(d.code, lap), b = pos(who, lap); return a == null || b == null ? null : a < b; };
      const until = all[i + 1]?.lap ?? m.lap;
      if (!Array.from({ length: Math.max(until - m.lap, 0) + 3 }, (_, k) => ahead(m.lap + k)).includes(up)) fails.push(`${d.code} lap ${m.lap}: "${m.text}" but ${name} never ends a lap that way`);
      const before = m.lap > 1 ? ahead(m.lap - 1) : null;
      if (before === up && ahead(m.lap) === up) fails.push(`${d.code} lap ${m.lap}: "${m.text}" but ${name} was already there`);
    }
    if (m.kind === "stop") { stops++; if (!data.stops[d.code].some(([lap]) => lap === m.lap)) fails.push(`${d.code}: no stop on lap ${m.lap}`); }
  });
  // A place gained or lost for good must be explained by a moment close to it. One held for two laps or less is left out on purpose
  for (let lap = 2; lap < d.laps - 2; lap++) {
    const a = pos(d.code, lap - 1), b = pos(d.code, lap), c = pos(d.code, lap + 2);
    const held = [2, 3].every((k) => lap - k < 1 || pos(d.code, lap - k) === a);
    if ((d.gap[lap - 1] ?? 0) > 150) continue; // laps behind: its place moves as others stop, not as it races
    if (held && a && b && c && Math.sign(b - a) && Math.sign(c - a) === Math.sign(b - a) && !all.some((m) => m.kind !== "start" && Math.abs(m.lap - lap) <= 3)) fails.push(`${d.code}: ${a} to ${b} on lap ${lap} has no moment`);
  }
}
console.log(`${total} moments, ${passes} named passes and ${stops} stops checked\nfails: ${fails.length ? `\n${fails.join("\n")}` : "none"}`);
