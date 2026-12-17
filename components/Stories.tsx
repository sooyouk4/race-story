import { bigCar } from "@/lib/livery";

export type StoryCard = { slug: string; place: string; title: string; team: string };

/** The races told in full, parked on the starting grid: the newest is at the front. Each car is the one its story follows. */
export function Stories({ title, rows }: { title: string; rows: StoryCard[] }) {
  return (
    <section className="grid-start dark" id="stories" aria-labelledby="stories-title">
      <h2 className="heading" id="stories-title">{title}</h2>
      <ol>
        {rows.map((s) => (
          <li key={s.slug}>
            <a href={`/${s.slug}`}>
              <span>{s.place}</span>
              <h3 className="card-title">{s.title}</h3>
              <span className="grid-box">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bigCar(s.team)} alt="" width={1174} height={419} loading="lazy" />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
