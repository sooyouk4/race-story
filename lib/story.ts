/**
 * What one race's story is made of. Each race has a file races/<name>/story.ts that fills these in:
 * the words, the pictures, and which scenes it uses in which order. The scenes themselves are shared.
 *
 * Everything here is plain data, so it can go from the server to the scenes in the browser.
 * Words that change as the reader scrolls are lists of beats: each text shows from its point onwards.
 * Words in {braces} are filled in by the scene, for example {lap} or {gain}.
 */

/** Track metres onto a 1920 × 1080 picture: `center` in metres sits in the middle, `width` metres fill it
 *  across, and `turn` degrees turns the track so its x axis points that way on screen (90 is up the picture). */
export type Frame = { center: [number, number]; width: number; turn: number };

export const onFrame = ({ center: [cx, cy], width, turn }: Frame) => {
  const k = 1920 / width, a = (turn * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  return (x: number, y: number): [number, number] => {
    const dx = x - cx, dy = y - cy;
    return [960 + k * (cos * dx - sin * dy), 540 - k * (sin * dx + cos * dy)];
  };
};

/** A frame that holds a whole circuit with no picture behind it, turned so that it is wide rather than tall. */
export function fitFrame(outline: [number, number][]): Frame {
  let best: Frame = { center: [0, 0], width: Infinity, turn: 0 };
  for (let turn = 0; turn < 180; turn += 5) {
    const a = (turn * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    const us = outline.map(([x, y]) => cos * x - sin * y), vs = outline.map(([x, y]) => sin * x + cos * y);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const width = 1.1 * Math.max(u1 - u0, ((v1 - v0) * 1920) / 1080), u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    if (width < best.width) best = { center: [cos * u + sin * v, cos * v - sin * u], width, turn };
  }
  return best;
}

/** The circuit as a line in a square of 1000, turned so that it is as large as it can be. */
export function circuitLine(outline: [number, number][]) {
  let best: { span: number; points: number[][] } | undefined;
  for (let turn = 0; turn < 180; turn += 3) {
    const a = (turn * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    const us = outline.map(([x, y]) => cos * x - sin * y), vs = outline.map(([x, y]) => -sin * x - cos * y);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)], span = Math.max(u1 - u0, v1 - v0);
    if (!best || span < best.span) best = { span, points: us.map((u, i) => [u - (u0 + u1) / 2, vs[i] - (v0 + v1) / 2]) };
  }
  const { span, points } = best!;
  return `M${points.map((p) => p.map((v) => Math.round((v / span) * 9600 + 5000) / 10).join(" ")).join("L")}Z`;
}

/** A picture, and optionally the short film made from it (its path without `.mp4`). */
/** `halves`: the picture is too large for one file, so its left and right halves are `-l` and `-r` beside `src`. */
export type Pic = { src: string; alt: string; film?: string; silent?: boolean; focus?: string; halves?: boolean };
/** From `at` onwards, show `text`. `at` is a lap, or how far through the scene (0 to 1). */
export type Beat = [at: number, text: string];
/** Which way a car steps aside on the road when another is alongside: -1 up, 1 down, 0 or missing stays. */
export type Lanes = Record<string, number | [lap: number, side: number][]>;

export const beat = (beats: Beat[], at: number) => (beats.filter(([b]) => b <= at).at(-1) ?? beats[0])[1];
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));

export type Block =
  /** The circuit from above (`sky` of the story), with what happened on it. The first one on the page is the page's title.
   *  With `len` it is pinned for that many screens and the race runs from `from` to `to`; without, everything is there at once. */
  | {
      type: "sky"; len?: number;
      /** {count} is how many marks there are so far, {gap} the metres between the two cars, {secs} the seconds behind the leader, {lost} how often the story's driver has been passed. `beats` replaces `text` as the race runs. */
      title: string; text?: string; beats?: Beat[];
      /** What lies on the road. `overtakes`: every one as a streak in the colour of the team that went past; `first`: only those for first place, with how often the story's driver lost it as the panel's large number;
       *  `climb`: every place the story's driver took; `start`: the cars themselves, from recorded positions;
       *  `gap`: the road between the story's driver and the rival each time the rival crosses the line. */
      show?: "overtakes" | "first" | "climb" | "start" | "gap";
      /** Laps driven, 0.5 is halfway round the first one. For `start`, seconds since the lights went out. */
      from?: number; to?: number;
      /** How close the picture is at the beginning and at the end, 1 is all of it, and the place in metres it looks at. */
      zoom?: [from: number, to: number]; look?: [x: number, y: number];
      /** The place of the story's driver in the panel, with a small chart of it over the race. */
      place?: boolean;
      /** Names for places on the track, in metres, from a moment on. `side` is where the name stands. `mine` is in the team's colour. */
      points?: { at: [number, number]; text: string; from?: number; side?: "up" | "down" | "left" | "right"; mine?: boolean }[];
      /** On the first screen only: a film across the whole screen that shrinks to a small frame as the reader scrolls, with the circuit under it. */
      film?: Pic;
      /** One car standing on the track, with a name that says more than who it is. */
      car?: { code: string; at: [number, number]; text: string };
    }
  /** A photograph across the whole screen with a title. `verdict` answers the question asked before it. */
  | { type: "still"; pic: Pic; title: string; text?: string; high?: boolean; key?: boolean; verdict?: { yes: string; no: string } }
  /** The two drivers the story follows, side by side with their cars and one number each. */
  | { type: "cast"; people: { code: string; number: string; text: string }[] }
  /** A question about what happens next. The answer comes back in a later scene (`verdict`). */
  | { type: "ask"; pic: Pic; high?: boolean; title: string; text: string; yes: string; no: string }
  /** A road seen from above, the camera staying with the story's driver. `start` plays the first two laps from recorded positions
   *  (beats by laps driven, 0.5 is halfway round the first); `laps` plays the gaps at the lap ends between `from` and `to` (beats by lap). */
  | {
      type: "road"; scene: "start" | "laps"; len: number; from: number; to: number;
      /** Metres (start) or seconds (laps) from the story's driver to the right edge. `bend` under 1 draws far cars closer than they are. */
      span: number; bend?: number; lanes?: Lanes;
      /** Where the story's driver is across the screen, 0 to 1. Further right when the others are behind. */
      here?: number; beats: Beat[];
      /** The large words: the story's driver's place, the gap to the rival, or the gap to the nearest car:
       *  the one behind while the story's driver leads, the leader when they do not. */
      show: "place" | "gap" | "nearest";
      /** Asked before the laps run. The answer comes back in a later scene (`verdict` of a duel). */
      ask?: { title: string; text: string; yes: string; no: string };
      /** What the answer turned out to be, from lap `at` on, when no duel follows to say it. */
      verdict?: { at: number; yes: string; no: string };
      /** What lies beside the road (public/road): trees unless it says otherwise. */
      land?: "dry" | "city" | "desert";
      /** Laps from `chase` in race.json, which has the gaps inside each lap too: `from`, `to`, beats and lanes are then laps driven, 38.5 is halfway round the 39th. */
      inside?: boolean;
      /** In a start scene: the place at every moment, not only at the lap ends. */
      live?: boolean;
    }
  /** Which tyres some cars had on lap `before`, and which on lap `after`. */
  | { type: "tyres"; title: string; text: string; before: number; after: number; drivers: string[] }
  /** One or two short stretches of track from above, the camera following both cars. Needs `duel` in race.json.
   *  `end` stops a clip early, 0 to 1.
   *  `cut` is how far through the scene the second one starts. `verdict` answers the question asked on the road. */
  | { type: "duel"; cut: number; tries: { clip: string; pic: Pic; zoom: number; car: number; title: string; beats: Beat[]; end?: number }[]; verdict?: { yes: string; no: string } }
  /** The first `cars` cars at the line, as far apart as they really were, the ways on from there, and under it where the numbers come from. */
  | { type: "result"; title: string; text: string; cars: number; notes: { title: string; text: string }[] };

export type Story = {
  /** The folder name, which is also the address: /2026-monza */
  slug: string;
  title: string;
  description: string;
  /** The picture shown when the link is shared, 1200 × 630. */
  share?: { src: string; alt: string };
  /** Reachable at its address but kept off the list, for a story still being made. */
  draft?: boolean;
  /** The story's driver, the one they race, and others named on the strips. */
  hero: string;
  rival: string;
  also: string[];
  /** How the race shows in the list of stories. */
  card: { pic?: Pic; title: string; text: string };
  /** The circuit from above for the `sky` scenes. Made from a diagram of the recorded track, so the same frame puts data on it. */
  sky: { pic: Pic; frame: Frame };
  blocks: Block[];
  /** The circuit from above for the whole-race replay at /<slug>/replay. Needs public/races/<slug>/replay.bin (data/replay.py). */
  replay?: { pic?: Pic; frame: Frame };
};
