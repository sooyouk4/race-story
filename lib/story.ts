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
export type Pic = { src: string; alt: string; film?: string; focus?: string };
/** From `at` onwards, show `text`. `at` is a lap, or how far through the scene (0 to 1). */
export type Beat = [at: number, text: string];
/** Which way a car steps aside on a strip when another is alongside: -1 up, 1 down, 0 or missing stays. */
export type Lanes = Record<string, number>;

export const beat = (beats: Beat[], at: number) => (beats.filter(([b]) => b <= at).at(-1) ?? beats[0])[1];
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));

export type Block =
  /** A photograph across the whole screen with a title. The first one on the page is the page's title. */
  | { type: "still"; pic?: Pic; title: string; text?: string; stack?: boolean }
  /** The chapters, numbered, each with its one-sentence summary. */
  | { type: "steps"; title: string }
  /** The first two laps over the circuit seen from above. One heading and text per lap: before lap 1 ends, during lap 2, after it.
   *  Without a picture the circuit is drawn from the recorded track. */
  | { type: "start"; pic?: Pic; frame: Frame; headings: string[]; texts: string[] }
  /** Which tyres some cars had on lap `before`, and which on lap `after`. */
  | { type: "tyres"; title: string; text: string; before: number; after: number; drivers: string[] }
  /** Photographs side by side, each with a short caption. */
  | { type: "shots"; title: string; shots: { pic: Pic; title: string; text: string }[] }
  /** The running order, played lap by lap on a strip as the reader scrolls. Beats are by lap. */
  | { type: "climb"; from: number; to: number; beats: Beat[]; lanes: Lanes; span: number }
  /** One place seen from above, with cars pinned where they were, positions in track metres. */
  | { type: "pinned"; pic: Pic; frame: Frame; title: string; text: string; pins: { code: string; at: [number, number]; title: string; text: string; side: "up" | "down"; back?: boolean }[] }
  /** Text and a photograph beside a slider that moves the running order between two laps. */
  | { type: "slider"; title: string; texts: string[]; shot?: { pic: Pic; title: string; text: string }; from: number; to: number; start: number; span: number; lanes: Lanes }
  /** The reader draws how they think the gap between the two goes, then sees what happened. */
  | {
      type: "chase"; from: number; ahead: number; behind: number; most: number; least: number; lines: number[]; ticks: number[];
      /** The two names next to Russell's line appear from the first lap and move clear of the line until the second. */
      sides: [number, number];
      /** The reader's guess is labelled at the finish until this lap. */
      guessUntil: number;
      ask: string; intro: string; beats: Beat[]; passed: string; stayed: string; end: string; saidLap: string; saidStayed: string; chart: string;
    }
  /** One average lap for the two, with speed, pedals and where the time is gained. Needs `lap` in race.json. */
  | { type: "lap"; pic: Pic; frame: Frame; title: string; label: string; first: string; lost: string; even: string; corner: string; end: string; chart: string; low: number; high: number; mark: number }
  /** Two short stretches of track from above, the cameras following both cars. Needs `duel` in race.json. */
  | { type: "duel"; cut: number; tries: { clip: string; pic: Pic; zoom: number; car: number; title: string; beats: Beat[] }[] }
  /** The final classification, and a way on from it. */
  | { type: "result"; title: string; link?: { href: string; label: string } }
  /** One sentence, large. */
  | { type: "statement"; text: string }
  /** Where the numbers come from. */
  | { type: "notes"; title: string; notes: { title: string; text: string }[] }
  /** A part of the story: it is a link in the menu and a numbered step. */
  | { type: "chapter"; id: string; nav: string; step: string; summary: string; blocks: Block[] };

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
