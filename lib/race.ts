/** One race's numbers, from races/<name>/race.json (written by data/build.py), and what the scenes ask of them. */

export type Driver = { team: string;
  code: string; name: string; grid: number; finish: number | null;
  /** Official result: laps driven, and the winner's race time or the gap to whoever won. */
  laps: number; time: number | null;
  /** Seconds the stewards added after the flag. */
  added: number;
  status: "Finished" | "Lapped" | "Retired";
  /** A tyre of null was not recorded. */
  stints: { tyre: string | null; from: number; to: number }[];
  end: number[]; pos: (number | null)[]; gap: (number | null)[]; lap: (number | null)[];
};
/** Two cars over one short stretch, by driver code: metres into the lap, speed, and the line to draw each on in the photograph. */
export type Clip = { id: string; lap: number; hz: number; from: number; at: Record<string, number[]>; speed: Record<string, number[]>; path: Record<string, number[]> };

/** What the page needs from race.json. The rest of the file (race control, track status) is for checking. */
export type RaceData = {
  meta: { race: string; year: number; circuit: string; date: string; laps: number };
  drivers: Driver[];
  /** The first two laps, for the start scene. The replay does without. */
  windows?: { start: { t0: number; hz: number; cars: Record<string, number[]> } };
  /** The circuit as one lap of the story's driver, metres. */
  track: { outline: [number, number][] };
  duel?: Clip[];
  /** Every overtake the timing data can place: laps driven when it happened, metres, who passed whom, and the place taken. A race may keep only the story's driver's. */
  passes?: [at: number, x: number, y: number, by: string, of: string, place: number][];
  /** Metres of track from the story's driver to the rival, at the end of each lap from lap `from` on. */
  behind?: { from: number; metres: number[] };
  /** Seconds each car is behind the story's driver, every `every` laps from lap `from` on. Null when far away. */
  chase?: { from: number; every: number; gaps: Record<string, (number | null)[]> };
};

export const pageData = (json: unknown): RaceData => {
  const { meta, drivers, windows, duel, passes, behind, chase, track } = json as RaceData;
  return { meta, drivers, windows, duel, passes, behind, chase, track: { outline: track.outline } };
};

/** 1 becomes 1st, 12 becomes 12th. */
export const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function makeRace(data: RaceData) {
  const { drivers } = data;
  const byCode = new Map(drivers.map((d) => [d.code, d]));
  const driver = (code: string) => byCode.get(code)!;
  const surname = (code: string) => driver(code).name.split(" ").slice(1).join(" ");

  /** Gap to the leader after `laps` completed laps. Fractions blend the two neighbouring lap ends. */
  function gapAt(code: string, laps: number): number | null {
    const g = driver(code).gap;
    const n = Math.floor(laps), k = laps - n;
    const a = g[n - 1];
    if (a == null) return null;
    if (k === 0) return a;
    const b = g[n];
    return b == null ? null : lerp(a, b, k);
  }

  /** Running order after `laps` completed laps, with gaps measured from whoever leads at that moment. */
  function orderAt(laps: number) {
    const rows = drivers
      .map((d) => ({ code: d.code, gap: gapAt(d.code, laps) }))
      .filter((r): r is { code: string; gap: number } => r.gap != null)
      .sort((a, b) => a.gap - b.gap);
    const lead = rows[0]?.gap ?? 0;
    return rows.map((r) => ({ ...r, gap: r.gap - lead }));
  }

  /** The same inside the laps that `chase` covers, for the cars near the story's driver. */
  function insideAt(laps: number) {
    const { from, every, gaps } = data.chase!, f = (laps - from) / every;
    const rows = Object.entries(gaps).flatMap(([code, g]) => {
      const i = clamp(Math.floor(f), 0, g.length - 2), a = g[i], b = g[i + 1];
      return a == null || b == null ? [] : [{ code, gap: lerp(a, b, clamp(f - i)) }];
    }).sort((a, b) => a.gap - b.gap);
    const lead = rows[0]?.gap ?? 0;
    return rows.map((r) => ({ ...r, gap: r.gap - lead }));
  }

  const start = data.windows?.start ?? { t0: 0, hz: 1, cars: {} };
  const someone = Object.values(start.cars)[0] ?? [0, 0];

  /** Position in metres, t seconds after lights out. */
  function startXY(code: string, t: number): [number, number] {
    const c = start.cars[code], last = c.length / 2 - 1;
    const f = clamp((t - start.t0) * start.hz, 0, last);
    const i = Math.min(Math.floor(f), last - 1), k = f - i;
    return [lerp(c[2 * i], c[2 * i + 2], k), lerp(c[2 * i + 1], c[2 * i + 3], k)];
  }

  /** Tyre a driver used on a lap, as people say it: "Medium". */
  const tyreOn = (code: string, lap: number) => {
    const t = driver(code).stints.find((s) => s.from <= lap && lap <= s.to)?.tyre;
    return t ? t.charAt(0) + t.slice(1).toLowerCase() : "Not recorded";
  };

  return {
    meta: data.meta, drivers, duel: data.duel ?? [], passes: data.passes ?? [], behind: data.behind ?? { from: 0, metres: [0, 0] }, outline: data.track.outline,
    LAPS: data.meta.laps,
    /** Seconds covered by the recorded start window (laps 1 and 2). */
    START_LENGTH: (someone.length / 2 - 1) / start.hz,
    driver, surname, gapAt, orderAt, insideAt, startXY, tyreOn,
  };
}

export type Race = ReturnType<typeof makeRace>;
