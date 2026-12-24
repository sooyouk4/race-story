// Reads every driver's key moments in every race and checks that each place follows from the sentence before it,
// and that the last one is the place the driver crossed the line in (race.json).
// Run: node data/check_places.mjs [--print]
import { readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, next) => next(s.startsWith("./") && !/\.\w+$/.test(s) ? `${s}.ts` : s, c) });
const root = new URL("..", import.meta.url), file = (p) => readFileSync(new URL(p, root));
const { makeRace, pageData } = await import(new URL("lib/race.ts", root)), { loadReplay } = await import(new URL("lib/replay.ts", root)), { momentsOf } = await import(new URL("lib/moments.ts", root));
const count = (names) => (/^(\d+) cars$/.exec(names)?.[1] ?? names.split(/, | and /).length) | 0, nth = "(\\d+)(?:st|nd|rd|th)";
let said = 0, total = 0, ends = 0; const fails = [], line = [];
for (const slug of readdirSync(new URL("races/", root)).filter((s) => /^\d/.test(s))) {
  globalThis.fetch = async () => new Response(file(`public/races/${slug}/replay.bin`));
  const race = makeRace(pageData(JSON.parse(file(`races/${slug}/race.json`)))), data = await loadReplay(slug);
  for (const d of race.drivers) {
    let at = null;
    for (const m of momentsOf(race, data, d.code)) {
      total++;
      const t = m.text, is = (re) => t.match(new RegExp(re)), bad = (want) => fails.push(`${slug} ${d.code} lap ${m.lap}: was ${at}, so ${want}, but "${t}"`);
      let x;
      if ((x = is(`is (?:still )?${nth} after the first lap`))) { at = +x[1]; if (d.pos[0] && at !== d.pos[0]) fails.push(`${slug} ${d.code}: ${at} after lap 1, officially ${d.pos[0]}`); }
      else if ((x = is(`${nth} when it starts again`))) at = +x[1];
      else if ((x = is(`Goes from ${nth} to ${nth}`))) { if (at != null && +x[1] !== at) bad(`from ${at}`); at = +x[2]; }
      else if ((x = is(`Keeps ${nth}`))) { if (at != null && +x[1] !== at) bad(`keeps ${at}`); at = +x[1]; }
      else if ((x = is(`^(Passes|Is passed by) (.+), now ${nth}`))) { const want = at + (x[1] === "Passes" ? -1 : 1) * count(x[2]); if (at != null && want !== +x[3]) bad(want); at = +x[3]; }
      else if ((x = is(`^(.+) comes? out of the pits ahead, now ${nth}`))) { const want = at + count(x[1]); if (at != null && want !== +x[2]) bad(want); at = +x[2]; }
      else if ((x = is(`^Moves up to ${nth} as (.+?) (?:stops?|go|goes) `))) { const want = at - count(x[2]); if (at != null && want !== +x[1]) bad(want); at = +x[1]; }
      else if (m.kind === "end") { ends++; const crossed = d.pos.at(-1), told = is(`Crosses the line ${nth}`); if (at != null && crossed && (told ? +told[1] : at) !== crossed) line.push(`${slug} ${d.code}: sentences end ${at}, crossed the line ${crossed}`); continue; }
      else continue;
      said++;
    }
  }
}
if (process.argv[2]) console.log([...fails, ...line].join("\n"));
console.log(`${total} moments, ${said} places checked: ${fails.length} do not follow from the one before\n${ends} finishes: ${line.length} end in another place than the one crossed the line in`);
