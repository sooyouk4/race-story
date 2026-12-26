/** Every race that can be watched again: any folder races/<name>/ with a race.json whose replay.bin is in public/races/<name>/.
 *  Nothing is listed by hand. Read on the server while the pages are built. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { type RaceData, pageData } from "@/lib/race";
import type { Year } from "@/lib/season";
import { type Frame, type Pic, type Story, fitFrame } from "@/lib/story";
import { listed } from "./index";
import { skies } from "./skies";

export type Watch = { slug: string; data: RaceData; hero: string; frame: Frame; pic?: Pic; story?: Story };

const ROOT = process.cwd();

export const watches: Watch[] = readdirSync(join(ROOT, "races"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(ROOT, "races", d.name, "race.json")) && existsSync(join(ROOT, "public/races", d.name, "replay.bin")))
  .map(({ name: slug }) => {
    const { meta, drivers, track } = pageData(JSON.parse(readFileSync(join(ROOT, "races", slug, "race.json"), "utf8")));
    const story = listed.find((r) => r.story.slug === slug)?.story;
    const hero = story?.hero ?? drivers.find((d) => d.finish === 1)!.code;
    return { slug, data: { meta, drivers, track }, hero, story, ...(story?.replay ?? skies[slug] ?? { frame: fitFrame(track.outline) }) };
  })
  .sort((a, b) => b.data.meta.date.localeCompare(a.data.meta.date));

export const findWatch = (slug: string) => watches.find((w) => w.slug === slug);

/** Where every driver finished in their last three races before a date, the latest first. Null is a race they did not finish. */
export const formBefore = (date: string) => {
  const form: Record<string, (number | null)[]> = {};
  for (const w of watches) if (w.data.meta.date < date) for (const d of w.data.drivers) if ((form[d.code] ??= []).length < 3) form[d.code].push(d.finish);
  return form;
};

/** Every driver's season, by surname: where they started and finished in the races on these dates. */
export function yearsOf(dates: string[]): Year[] {
  const years = new Map<string, Year>();
  for (const w of watches) {
    const i = dates.indexOf(w.data.meta.date);
    if (i < 0) continue;
    for (const { code, name, grid, finish, team } of w.data.drivers) {
      if (!years.has(code)) years.set(code, { code, name, surname: name.split(" ").slice(1).join(" "), runs: dates.map(() => null) });
      years.get(code)!.runs[i] = { grid, finish, team };
    }
  }
  return [...years.values()].sort((a, b) => a.surname.localeCompare(b.surname));
}
