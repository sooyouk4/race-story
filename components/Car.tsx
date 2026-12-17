"use client";
import { carImage } from "@/lib/livery";
import { useRace } from "@/lib/RaceContext";

/** Width over height of every car picture, set by design/shots/make_cars.py. */
export const CAR_RATIO = 2.5;

/** Where a driver's car picture is, for scenes that draw it inside an SVG. */
export const useCarImage = () => {
  const { driver } = useRace();
  return (code: string) => carImage(driver(code).team);
};

export function Car({ code, className, style }: { code: string; className?: string; style?: React.CSSProperties }) {
  const src = useCarImage()(code);
  // Plain img: the files are already cut to size, and there are up to twenty of them on one strip
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} style={style} src={src} alt="" width={640} height={256} draggable={false} />;
}
