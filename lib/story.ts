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
export type Pic = { src: string; alt: string; film?: string; silent?: boolean; focus?: string };
/** From `at` onwards, show `text`. `at` is a lap, or how far through the scene (0 to 1). */
export type Beat = [at: number, text: string];
/** Which way a car steps aside on the road when another is alongside: -1 up, 1 down, 0 or missing stays. */
export type Lanes = Record<string, number | [lap: number, side: number][]>;

export const beat = (beats: Beat[], at: number) => (beats.filter(([b]) => b <= at).at(-1) ?? beats[0])[1];
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));

export type Block =
  /** A photograph across the whole screen with a title. The first one on the page is the page's title. */
  | { type: "still"; pic?: Pic; title: string; text?: string; stack?: boolean }
  /** The two drivers the story follows, side by side with their cars and starting places. */
  | { type: "cast"; title: string; people: { code: string; text: string }[] }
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
  /** Every overtake of the race, a block for each, piled up on the circuit where it happened as the laps go by. Needs `passes` in race.json.
   *  `turn` is how far the circuit is turned, in degrees: pick one that puts the busiest parts in front. Beats by laps driven.
   *  `marks` name a place (metres) from a lap on, and count the overtakes inside `box` (x from, x to, y from, y to). */
  | { type: "passes"; len: number; turn: number; beats: Beat[]; marks?: { at: [number, number]; text: string; from: number; box: [number, number, number, number] }[] }
  /** Which tyres some cars had on lap `before`, and which on lap `after`. */
  | { type: "tyres"; title: string; text: string; before: number; after: number; drivers: string[] }
  /** One or two short stretches of track from above, the camera following both cars. Needs `duel` in race.json.
   *  `end` stops a clip early, 0 to 1.
   *  `cut` is how far through the scene the second one starts. `verdict` answers the question asked on the road. */
  | { type: "duel"; cut: number; tries: { clip: string; pic: Pic; zoom: number; car: number; title: string; beats: Beat[]; end?: number }[]; verdict?: { yes: string; no: string } }
  /** The first `cars` cars cross the finish line, as far apart as they really were. */
  | { type: "finish"; cars: number; text: string }
  /** The final classification, and a way on from it. */
  | { type: "result"; title: string; link?: { href: string; label: string } }
  /** Where the numbers come from. */
  | { type: "notes"; title: string; notes: { title: string; text: string }[] }
  /** A part of the story: it is a link in the menu. */
  | { type: "chapter"; id: string; nav: string; blocks: Block[] };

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
  blocks: Block[];
  /** The circuit from above for the whole-race replay at /<slug>/replay. Needs public/races/<slug>/replay.bin (data/replay.py). */
  replay?: { pic?: Pic; frame: Frame };
};
