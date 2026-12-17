"use client";
import Image from "next/image";
import { CAR_RATIO, useCarImage } from "./Car";
import { type Clip, clamp, lerp } from "@/lib/race";
import { useRace } from "@/lib/RaceContext";
import { type Block, beat } from "@/lib/story";
import { useProgress } from "@/lib/useProgress";
import { useSize } from "@/lib/useSize";

type Pose = { x: number; y: number; deg: number };
type Moment = { clip: Clip; lead: number; speed: Record<string, number>; at: Record<string, Pose> };

/** A value between two samples of a recorded list. */
const sample = (list: number[], f: number) => { const i = Math.min(Math.floor(f), list.length - 2); return lerp(list[i], list[i + 1], f - i); };

/** Where a car is in the photograph, `m` metres into the lap. Paths hold one point every two metres. */
function pose(clip: Clip, who: string, m: number): Pose {
  const p = clip.path[who], last = p.length / 2 - 1;
  const point = (q: number) => {
    const f = clamp((q - clip.from) / 2, 0, last - 0.001), i = Math.floor(f), k = f - i;
    return [lerp(p[2 * i], p[2 * i + 2], k), lerp(p[2 * i + 1], p[2 * i + 3], k)];
  };
  const [x, y] = point(m), [ax, ay] = point(m - 7), [bx, by] = point(m + 7);
  return { x, y, deg: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
}

/** Both cars `k` of the way through a clip. `lead` is how many metres the first is ahead of the second. */
function moment(clip: Clip, [a, b]: [string, string], k: number): Moment {
  const f = k * (clip.at[a].length - 1), ma = sample(clip.at[a], f), mb = sample(clip.at[b], f);
  return { clip, lead: ma - mb, speed: { [a]: sample(clip.speed[a], f), [b]: sample(clip.speed[b], f) }, at: { [a]: pose(clip, a, ma), [b]: pose(clip, b, mb) } };
}

function Cars({ m, pair, unit, size }: { m: Moment; pair: [string, string]; unit: number; size: number }) {
  const { surname } = useRace();
  const image = useCarImage();
  // The rival is drawn first so the story's driver is on top; names go on opposite sides
  return [pair[1], pair[0]].map((who) => {
    const { x, y, deg } = m.at[who], w = size * unit, side = who === pair[0] ? -1 : 1;
    const tilt = Math.abs(Math.sin((deg * Math.PI) / 180)), reach = (size * (0.26 + 0.3 * tilt) + 8) * unit;
    return (
      <g key={who} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
        <image href={image(who)} x={-w / 2} y={-w / CAR_RATIO / 2} width={w} height={w / CAR_RATIO} transform={`rotate(${deg.toFixed(2)})`} />
        <text y={side * (reach + 8 * unit)} fontSize={16 * unit} textAnchor="middle" dominantBaseline="central">{surname(who)}</text>
      </g>
    );
  });
}

export function Duel({ cut, tries }: Extract<Block, { type: "duel" }>) {
  const { duel, surname, hero, rival } = useRace();
  const pair: [string, string] = [hero, rival];
  const clips = tries.map((t) => duel.find((c) => c.id === t.clip)!);
  const [ref, p] = useProgress<HTMLElement>();
  const [stage, { w, h }] = useSize<HTMLDivElement>(1440, 844);
  const now = p < cut ? 0 : 1, small = w < 768;
  const ks = [clamp((p - 0.03) / (cut - 0.07)), clamp((p - cut - 0.04) / 0.37)];
  const m = moment(clips[now], pair, ks[now]), k = ks[now];
  const gap = Math.round(Math.abs(m.lead));
  return (
    <section className="scene" ref={ref} style={{ "--len": 7 } as React.CSSProperties}>
      <div className="stage duel">
        <div className="view" ref={stage}>
          {tries.map((s, i) => {
            const at = moment(clips[i], pair, ks[i]), car = s.car * (small ? 0.68 : 1);
            // The photograph covers the screen and slides so the two cars stay in the middle of it
            const scale = Math.max(w / 1920, h / 1080) * (small ? 1 : s.zoom);
            const x = (at.at[hero].x + at.at[rival].x) / 2, y = (at.at[hero].y + at.at[rival].y) / 2;
            const left = clamp(w * 0.5 - x * scale, w - 1920 * scale, 0), top = clamp(h * 0.56 - y * scale, h - 1080 * scale, 0);
            return (
              <div key={s.pic.src} className={i === now ? "cam on" : "cam"} style={{ width: 1920 * scale, height: 1080 * scale, transform: `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)` }}>
                <Image src={s.pic.src} alt={i === now ? s.pic.alt : ""} fill sizes="(max-width: 767px) 360vw, 150vw" />
                <svg viewBox="0 0 1920 1080" aria-hidden><Cars m={at} pair={pair} unit={1 / scale} size={car} /></svg>
              </div>
            );
          })}
        </div>
        <div className="wrap over">
          <div className="say">
            <div className="label num">Lap {m.clip.lap}</div>
            <h2 className="heading">{tries[now].title}</h2>
            <p>{beat(tries[now].beats, k)}</p>
          </div>
          <dl className="reads num">
            <div><dt>{surname(hero)}</dt><dd>{Math.round(m.speed[hero])} km/h</dd></div>
            <div><dt>{surname(rival)}</dt><dd>{Math.round(m.speed[rival])} km/h</dd></div>
            <div><dt>{surname(hero)} is</dt><dd>{gap === 0 ? "level" : `${gap} m ${m.lead > 0 ? "ahead" : "behind"}`}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
