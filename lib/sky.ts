import { clamp, lerp } from "./race";
import { type Frame, onFrame } from "./story";

export type Point = [number, number];

/** The circuit on its photograph from above, which is always 1920 by 1080. Places on the track are metres from the finish line. */
export function wayOf(outline: Point[], frame: Frame) {
  const n = outline.length, on = onFrame(frame), drawn = outline.map(([x, y]) => on(x, y)), along = [0];
  for (let i = 1; i <= n; i++) along.push(along[i - 1] + Math.hypot(outline[i % n][0] - outline[i - 1][0], outline[i % n][1] - outline[i - 1][1]));
  const round = along[n];

  /** The place on the track closest to a point in metres. */
  const near = (x: number, y: number) => {
    let best = Infinity, at = 0;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % n], l = along[i + 1] - along[i] || 1;
      const k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l)), off = Math.hypot(lerp(ax, bx, k) - x, lerp(ay, by, k) - y);
      if (off < best) { best = off; at = along[i] + k * l; }
    }
    return at;
  };
  const spot = (m: number): Point => {
    const q = ((m % round) + round) % round;
    let i = 0, j = n - 1;
    while (i < j) { const mid = (i + j + 1) >> 1; if (along[mid] <= q) i = mid; else j = mid - 1; }
    const k = (q - along[i]) / (along[i + 1] - along[i] || 1), a = drawn[i], b = drawn[(i + 1) % n];
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  };
  /** Which way the cars drive there, in degrees on the picture. */
  const turn = (m: number) => { const a = spot(m - 9), b = spot(m + 9); return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; };
  /** A point on the picture, `aside` pixels to the right of the middle of the track. */
  const at = (m: number, aside = 0): Point => {
    const [x, y] = spot(m);
    const a = (turn(m) * Math.PI) / 180;
    // Rounded, so that the server and the browser write the same numbers
    return [Math.round((x - Math.sin(a) * aside) * 100) / 100, Math.round((y + Math.cos(a) * aside) * 100) / 100];
  };
  /** The track from one place to another, for a path. */
  const line = (from: number, to: number, aside = 0) => {
    const steps = Math.max(2, Math.ceil((to - from) / 14));
    return `M${Array.from({ length: steps + 1 }, (_, i) => at(lerp(from, to, i / steps), aside).map((v) => v.toFixed(1)).join(" ")).join("L")}`;
  };
  return { round, near, at, turn, line, on };
}
export type Way = ReturnType<typeof wayOf>;

/** Gives each place a strip of the road, so that marks lying within `room` metres of each other are side by side. */
export function strips(places: number[], room: number, round: number) {
  const taken: number[][] = [];
  return places.map((m) => {
    let i = taken.findIndex((t) => t.every((o) => Math.min(Math.abs(m - o), round - Math.abs(m - o)) > room));
    if (i < 0) i = taken.push([]) - 1;
    taken[i].push(m);
    return Math.ceil(i / 2) * (i % 2 ? 1 : -1);
  });
}

/** How the picture lies on the screen: it always covers it, `zoom` brings it closer, and on a tall screen it is turned
 *  a quarter to the left, so that the circuit stands up and the words keep the lower end. */
export function camera({ w, h, zoom, look, sure }: { w: number; h: number; zoom: number; look: Point; sure: number }) {
  const tall = h > w * 1.1, [W, H] = tall ? [1080, 1920] : [1920, 1080];
  const scale = Math.max(w / W, h / H) * zoom;
  const lie = ([x, y]: Point): Point => (tall ? [y, 1920 - x] : [x, y]);
  const [u, v] = lie(look);
  const left = clamp(w / 2 - u * scale, w - W * scale, 0), top = clamp(h * sure - v * scale, h - H * scale, 0);
  return {
    tall, scale,
    put: (p: Point): Point => { const [x, y] = lie(p); return [left + x * scale, top + y * scale]; },
    /** For a picture drawn `size` times its 1920 pixels, with its upper left corner as the origin. */
    move: (size: number) => `translate3d(${left.toFixed(1)}px, ${(top + (tall ? H * scale : 0)).toFixed(1)}px, 0)${tall ? " rotate(-90deg)" : ""} scale(${(scale / size).toFixed(5)})`,
    lean: tall ? -90 : 0,
  };
}

/** Puts names next to their places so that none covers another: the earlier ones stay where they are, the last one always shows.
 *  A name is beside a road that runs up or down the screen, and above or below one that runs across, `clear` pixels from the middle of it.
 *  It may move out by up to `reach` steps, and is left out where there is no room. Nothing is named below `low`, where the words are. */
export function spread<T extends { x: number; y: number; wide: number; steep?: boolean; clear?: number }>(tags: T[], w: number, low: number, reach: number) {
  const high = 28, boxes: number[][] = [], steps = Array.from({ length: reach }, (_, i) => i);
  const meet = (a: number[], b: number[]) => a[0] < b[2] + 4 && b[0] < a[2] + 4 && a[1] < b[3] + 3 && b[1] < a[3] + 3;
  const around = ({ x, y, wide, steep, clear = 15 }: T) => {
    const beside = steps.flatMap((s) => [0, -30, 30].flatMap((up) => [[x + clear + s * 46, y - high / 2 + up], [x - wide - clear - s * 46, y - high / 2 + up]]));
    const over = steps.flatMap((s) => [[x - wide / 2, y - high - clear - s * 31], [x - wide / 2, y + clear + s * 31]]);
    return (steep ? [...beside, ...over] : [...over, ...beside]).map(([l, t]) => [l, t, l + wide, t + high]);
  };
  const fits = (b: number[]) => b[0] > 8 && b[2] < w - 8 && b[1] > 68 && b[3] < low;
  const put = tags.map((t) => { const b = around(t).find((b) => fits(b) && !boxes.some((o) => meet(b, o))); if (b) boxes.push(b); return b; });
  const last = tags.length - 1;
  if (last >= 0 && !put[last]) {
    const b = around(tags[last]).find(fits);
    if (b) { put.forEach((o, i) => { if (o && meet(o, b)) put[i] = undefined; }); put[last] = b; }
  }
  return tags.flatMap((t, i) => (put[i] ? [{ ...t, left: put[i]![0], top: put[i]![1] }] : []));
}
