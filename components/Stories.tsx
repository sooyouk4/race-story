import { bigCar, teamStyle } from "@/lib/livery";

export type StoryCard = { slug: string; place: string; title: string; text: string; team: string };

/** The races told in full, each in its driver's colours. */
export function Stories({ rows }: { rows: StoryCard[] }) {
  return (
    <section className="stories" aria-label="Stories">
      {rows.map((s) => (
        <a key={s.slug} className="team" href={`/${s.slug}`} style={teamStyle(s.team)}>
          <p>{s.place}</p>
          <h2 className="display">{s.title}</h2>
          <p>{s.text}</p>
          <span className="btn">Read the story</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bigCar(s.team)} alt="" width={1174} height={419} loading="lazy" />
        </a>
      ))}
    </section>
  );
}
