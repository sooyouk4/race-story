import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Blocks, chaptersOf } from "@/components/Blocks";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { RaceProvider } from "@/lib/RaceContext";
import { findRace, races } from "@/races";

type Props = { params: Promise<{ race: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => races.map((r) => ({ race: r.story.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { story } = findRace((await params).race)!;
  const { title, description, share } = story;
  const images = share && [{ url: share.src, width: 1200, height: 630, alt: share.alt }];
  return { title, description, robots: story.draft ? { index: false } : undefined, openGraph: { title, description, type: "article", siteName: "Race Story", url: `/${story.slug}`, images }, twitter: { card: "summary_large_image", title, description, images } };
}

export default async function Page({ params }: Props) {
  const race = findRace((await params).race);
  if (!race) notFound();
  const { story, data } = race;
  return (
    <RaceProvider data={data} cast={{ hero: story.hero, rival: story.rival, also: story.also }}>
      <Nav back={{ href: "/#stories", label: "All stories" }} from={[{ href: `/${story.slug}/result`, label: data.meta.circuit }]} chapters={chaptersOf(story.blocks).map((c) => [c.id, c.nav])} />
      <main id="top"><Blocks blocks={story.blocks} /></main>
      <Footer />
    </RaceProvider>
  );
}
