"use client";
import Image from "next/image";
import { CAR_RATIO, useCarImage } from "./Car";
import { clamp } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Block, onFrame } from "@/lib/story";
import { useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Pose = { x: number; y: number; deg: number };
type Where = (code: string, t: number) => Pose;

/** Screen position and heading. The heading looks further ahead while the car is standing on the grid. */
const poser = (xy: (code: string, t: number) => [number, number]): Where => (code, t) => {
  const [x, y] = xy(code, t);
  for (const d of [0.5, 1, 2, 4, 8, 12]) {
    const [ax, ay] = xy(code, t - d), [bx, by] = xy(code, t + d);
    if (Math.hypot(bx - ax, by - ay) > 12) return { x, y, deg: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
  }
  return { x, y, deg: 0 };
};

function MapCar({ code, at, kind }: { code: string; at: Pose; kind?: "hero" | "rival" }) {
  const { x, y, deg } = at;
  const image = useCarImage();
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg.toFixed(2)})`}>
      <g className={kind ? `d ${kind}` : "d"}><image href={image(code)} x={-50} y={-50 / CAR_RATIO} width={100} height={100 / CAR_RATIO} /></g>
    </g>
  );
}

/** A name on a thin line from the car into the infield. The rival's name runs forward from the line, the hero's back.
 *  `px` is how many map units one screen pixel covers, which keeps the type the same size at every width. */
function label(name: string, at: Pose, run: -1 | 1, px: number) {
  const { x, y, deg } = at;
  const a = (deg * Math.PI) / 180, tx = Math.cos(a), ty = Math.sin(a), nx = -ty, ny = tx;
  const half = name.length * 4.3 * px;
  // From the middle of the word to its edge: far when the line meets it sideways, near when it meets it from below
  const out = 40 * px + 0.9 * (Math.abs(nx) * half + Math.abs(ny) * 7 * px);
  const along = run * Math.abs(tx) * (Math.abs(tx) * half + Math.abs(ty) * 7 * px);
  const to = (d: number) => `${(x + nx * d * px).toFixed(1)} ${(y + ny * d * px).toFixed(1)}`;
  return { name, half, line: `M${to(12)}L${to(32)}`, x: clamp(x + nx * out + tx * along, half, 1920 - half), y: y + ny * out + ty * along };
}

/** Both names, moved apart up and down when a tight corner brings them together. */
function MapLabels({ hero, rival, px }: { hero: { name: string; at: Pose }; rival: { name: string; at: Pose }; px: number }) {
  const r = label(rival.name, rival.at, 1, px), a = label(hero.name, hero.at, -1, px);
  const beside = clamp((r.half + a.half + 12 * px - Math.abs(r.x - a.x)) / (12 * px));
  const push = (beside * Math.max(0, 20 * px - Math.abs(a.y - r.y))) / 2 * (a.y < r.y ? -1 : 1);
  return [{ ...r, y: r.y - push }, { ...a, y: a.y + push }].map((l) => (
    <g key={l.name}>
      <path d={l.line} />
      <text x={l.x.toFixed(1)} y={Math.min(l.y, 1080 - 14 * px).toFixed(1)} fontSize={16 * px} textAnchor="middle" dominantBaseline="central">{l.name}</text>
    </g>
  ));
}

export function StartMap({ pic, frame: view, headings, texts }: Extract<Block, { type: "start" }>) {
  const { drivers, driver, surname, startXY, START_LENGTH, hero, rival, outline } = useRace();
  const map = onFrame(view);
  const pose = poser((code, t) => map(...startXY(code, t)));
  const [ref, p] = useProgress<HTMLElement>();
  const [frame, { w }] = useSize<HTMLDivElement>(1440, 810);
  const px = 1920 / w;
  const t = p * START_LENGTH;
  const me = driver(hero);
  const laps = me.end.filter((e) => e <= t + 0.5).length;
  const place = laps === 0 ? me.grid : me.pos[laps - 1];
  return (
    <section className="scene" ref={ref} style={{ "--len": 4 } as React.CSSProperties}>
      <div className="stage map">
        <div className="frame" ref={frame}>
          {pic && <Image src={pic.src} alt={pic.alt} fill sizes="100vw" loading="eager" />}
          <svg viewBox="0 0 1920 1080" aria-hidden>
            {!pic && <path className="circuit" d={`M${outline.map(([x, y]) => map(x, y).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`} />}
            {drivers.filter((d) => d.code !== hero && d.code !== rival).map((d) => <MapCar key={d.code} code={d.code} at={pose(d.code, t)} />)}
            <MapCar code={rival} at={pose(rival, t)} kind="rival" />
            <MapCar code={hero} at={pose(hero, t)} kind="hero" />
            <MapLabels hero={{ name: surname(hero), at: pose(hero, t) }} rival={{ name: surname(rival), at: pose(rival, t) }} px={px} />
          </svg>
        </div>
        <div className="map-copy"><div className="wrap">
          <div className="label num">Lap {Math.min(laps + 1, 2)}</div>
          <h2 className="heading num">{headings[laps] ?? `P${place}`}</h2>
          <p>{texts[laps]}</p>
        </div></div>
      </div>
    </section>
  );
}
