/** The whole race, every car, read from public/races/<slug>/replay.bin (written by data/replay.py, which describes the file).
 *  Times here are replay seconds: seconds since lights out, with a long stop of the race cut out. */

import { clamp } from "./race";

type Head = {
  /** Positions were mostly missing and were worked out from lap times (data/sparse.py). */
  rebuilt?: boolean;
  hz: number; gapEvery: number; samples: number; end: number; none: number; codes: string[];
  /** When a retired car came to rest. */
  out: Record<string, number>;
  /** The running order from a moment on, as indexes into `codes`. */
  order: [at: number, who: number[]][];
  flags: { kind: "sc" | "vsc" | "red" | "restart"; from: number; to: number }[];
  ends: Record<string, (number | null)[]>;
  stops: Record<string, [lap: number, from: number, to: number | null][]>;
};
/** Seconds to another car, whole laps when it is that far, or null when timing had no value. */
export type Gap = { s: number } | { laps: number } | null;

export async function loadReplay(url: string) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`No replay at ${url}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size = new DataView(buf).getUint32(0, true);
  const head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
  const { hz, gapEvery, samples, codes, none, order, ends, out } = head;

  // Each column is stored as changes from one sample to the next
  const raw = new Int16Array(buf, 4 + size), slow = Math.ceil(samples / gapEvery);
  let at = 0;
  const column = (n: number) => { const c = raw.subarray(at, at + n); at += n; for (let i = 1; i < n; i++) c[i] += c[i - 1]; return c; };
  const cars = new Map(codes.map((code) => [code, { x: column(samples), y: column(samples), lead: column(slow), ahead: column(slow) }]));

  /** Position in metres, on a smooth curve through the recorded points. */
  function xy(code: string, p: number): [number, number] {
    const { x, y } = cars.get(code)!;
    const f = clamp(p * hz, 0, samples - 1), i = Math.min(Math.floor(f), samples - 2), k = f - i;
    const a = Math.max(i - 1, 0), d = Math.min(i + 2, samples - 1);
    const on = (v: Int16Array) => (2 * v[i] + (v[i + 1] - v[a]) * k + (2 * v[a] - 5 * v[i] + 4 * v[i + 1] - v[d]) * k * k + (3 * v[i] - v[a] - 3 * v[i + 1] + v[d]) * k * k * k) / 20;
    return [on(x), on(y)];
  }

  /** Which way the car points, as a step in metres. A standing car looks further back and ahead for its answer. */
  function heading(code: string, p: number): [number, number] {
    for (const [d, least] of [[0.25, 4], [1, 8], [3, 12], [8, 12], [20, 12], [60, 12]]) {
      const [ax, ay] = xy(code, p - d), [bx, by] = xy(code, p + d);
      if (Math.hypot(bx - ax, by - ay) > least) return [bx - ax, by - ay];
    }
    return [1, 0];
  }

  const orderAt = (p: number) => {
    let lo = 0, hi = order.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (order[m][0] <= p) lo = m; else hi = m - 1; }
    return order[lo][1].map((i) => codes[i]);
  };

  const gap = (code: string, to: "lead" | "ahead", p: number): Gap => {
    const v = cars.get(code)![to][clamp(Math.floor((p * hz) / gapEvery), 0, slow - 1)];
    return v === none ? null : v < 0 ? { laps: -v } : { s: v / 100 };
  };

  /** A driver's place each time it changes, until they retire. */
  const places = (code: string) => {
    const i = codes.indexOf(code), list: [number, number][] = [];
    for (const [t, who] of order) {
      if (t > (out[code] ?? Infinity)) break;
      const place = who.indexOf(i) + 1;
      if (place !== list.at(-1)?.[1]) list.push([t, place]);
    }
    return list;
  };

  /** When the first car finished each lap. */
  const lapEnds = Array.from({ length: Math.max(...codes.map((c) => ends[c].length)) }, (_, n) =>
    Math.min(...codes.filter((c) => !(c in out) || (ends[c][n] ?? Infinity) <= out[c]).map((c) => ends[c][n] ?? Infinity)));
  const lapAt = (p: number) => Math.min(lapEnds.filter((e) => e <= p).length + 1, lapEnds.length);
  const lapsDone = (code: string, p: number) => ends[code].filter((e) => e != null && e <= p).length;

  return { ...head, xy, heading, orderAt, gap, places, lapEnds, lapAt, lapsDone, isOut: (code: string, p: number) => p >= (out[code] ?? Infinity) };
}

export type Replay = Awaited<ReturnType<typeof loadReplay>>;
