import { type RaceData, pageData } from "@/lib/race";
import type { Story } from "@/lib/story";
import abuDhabi2026 from "./2026-abu-dhabi/race.json";
import { story as abuDhabi2026Story } from "./2026-abu-dhabi/story";
import saoPaulo2026 from "./2026-sao-paulo/race.json";
import { story as saoPaulo2026Story } from "./2026-sao-paulo/story";
import lasVegas2026 from "./2026-las-vegas/race.json";
import { story as lasVegas2026Story } from "./2026-las-vegas/story";
import monza2026 from "./2026-monza/race.json";
import { story as monza2026Story } from "./2026-monza/story";
import hungary2026 from "./2026-hungary/race.json";
import { story as hungary2026Story } from "./2026-hungary/story";

/** Every story, newest race first. A draft has its address but stays off the list. To add a race: make races/<name>/ with config.json and story.ts,
 *  build its race.json with data/build.py, and add it here. */
export const races: { story: Story; data: RaceData }[] = [
  { story: abuDhabi2026Story, data: pageData(abuDhabi2026) },
  { story: saoPaulo2026Story, data: pageData(saoPaulo2026) },
  { story: lasVegas2026Story, data: pageData(lasVegas2026) },
  { story: monza2026Story, data: pageData(monza2026) },
  { story: hungary2026Story, data: pageData(hungary2026) },
];

export const findRace = (slug: string) => races.find((r) => r.story.slug === slug);

/** The stories on the list, newest race first. */
export const listed = races.filter((r) => !r.story.draft);
