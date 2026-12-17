import { carImage, teamStyle } from "@/lib/livery";

export type Finisher = { code: string; surname: string; team: string; place: number; gap: number };

/** The room one car and its name take along the road, as a part of the distance between the first car and the last: lying down, and standing up on a phone. */
const ROOM = 0.18, ROOM_TALL = 0.25;

/** Every car gets the next lane along that has room for it. */
function lanes(at: number[], room: number) {
  const last: number[] = [];
  const lane = at.map((x, i) => {
    const order = last.map((_, k) => (k + i) % last.length).sort((a, b) => last[a] - last[b]);
    let k = order.find((n) => x - last[n] >= room) ?? last.length;
    if (i === 1) k = 1;
    last[k] = x;
    return k;
  });
  return { lane, count: Math.max(2, last.length) };
}

export const say = (s: number) => (s < 10 ? s.toFixed(1) : String(Math.round(s)));

/** The finish from above: the winner at the line, the others as far behind as the seconds between them. The last car shown is always at the far end of the road. */
export function FinishRoad({ cars }: { cars: Finisher[] }) {
  const far = cars.at(-1)!.gap, at = cars.map((c) => c.gap / far);
  const wide = lanes(at, ROOM), tall = lanes(at, ROOM_TALL);
  return (
    <ol className="finish-road" style={{ "--lanes": wide.count, "--tall-lanes": tall.count } as React.CSSProperties}>
      {cars.map((c, i) => (
        <li key={c.code} style={{ ...teamStyle(c.team), "--at": at[i].toFixed(4), "--lane": wide.lane[i], "--tall-lane": tall.lane[i], "--i": i } as React.CSSProperties}>
          <p><b className="team"><i>{c.place}</i> {c.surname}</b> {i > 0 && <span>+{say(c.gap)} s</span>}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={carImage(c.team)} alt="" width={640} height={256} />
        </li>
      ))}
    </ol>
  );
}
