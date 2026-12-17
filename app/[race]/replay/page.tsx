import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bar } from "@/components/Bar";
import { Replay } from "@/components/Replay";
import { RaceProvider } from "@/lib/RaceContext";
import { findWatch, formBefore, watches } from "@/races/replays";
import { seasonDrivers, seasonRaces } from "@/races/season";

type Props = { params: Promise<{ race: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => watches.map((w) => ({ race: w.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, story, data } = findWatch((await params).race)!;
  const title = `Watch ${data.meta.circuit} ${data.meta.year} again`;
  const description = `The whole ${data.meta.year} ${data.meta.race} from above. Pick any driver and follow them from start to finish.`;
  const images = story?.share && [{ url: story.share.src, width: 1200, height: 630, alt: story.share.alt }];
  return { title, description, openGraph: { title, description, type: "website", siteName: "Race Story", url: `/${slug}/replay`, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function Page({ params }: Props) {
  const watch = findWatch((await params).race);
  if (!watch) notFound();
  const { slug, data, hero, frame, pic, story } = watch;
  const place = seasonRaces.find((r) => r.date === data.meta.date)?.place ?? data.meta.circuit;
  return (
    <RaceProvider data={data} cast={{ hero, rival: "", also: [] }}>
      <Bar back={{ href: `/${slug}/result`, label: place }} from={[{ href: `/${slug}`, label: "The story" }, ...seasonDrivers.map((d) => ({ href: `/drivers/${d.slug}`, label: d.surname }))]}>
        {story && <a href={`/${slug}`}>Read the story</a>}
      </Bar>
      <Replay slug={slug} frame={frame} pic={pic} form={formBefore(data.meta.date)} />
    </RaceProvider>
  );
}
