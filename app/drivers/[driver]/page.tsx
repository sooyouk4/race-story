import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bar } from "@/components/Bar";
import { Footer } from "@/components/Footer";
import { Season } from "@/components/Season";
import { CARS, YEAR, findDriver, seasonDrivers, seasonRaces } from "@/races/season";

type Props = { params: Promise<{ driver: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => seasonDrivers.map((d) => ({ driver: d.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name, slug } = findDriver((await params).driver)!;
  const title = `${name} in ${YEAR}`, description = `Where ${name} started and finished in every Formula 1 race of ${YEAR}. Pick one to watch it.`;
  return { title, description, openGraph: { title, description, type: "website", siteName: "Race Story", url: `/drivers/${slug}` } };
}

export default async function Page({ params }: Props) {
  const driver = findDriver((await params).driver);
  if (!driver) notFound();
  const i = seasonDrivers.indexOf(driver), next = seasonDrivers[(i + 1) % seasonDrivers.length];
  return (
    <>
      <Bar back={{ href: "/#drivers", label: "All drivers" }} from={seasonRaces.flatMap((r) => (r.watch ? [{ href: `/${r.watch.slug}/result`, label: r.place }] : []))}><a href={`/drivers/${next.slug}`}>Next: {next.surname}</a></Bar>
      <main id="top"><Season year={driver.year} cars={CARS} races={seasonRaces.map((r) => ({ round: r.round, place: r.place, slug: r.watch?.slug }))} /></main>
      <Footer />
    </>
  );
}
