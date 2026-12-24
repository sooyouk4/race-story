"use client";
import { createContext, useContext, useMemo } from "react";
import type { Story } from "./story";
import { type Race, type RaceData, makeRace } from "./race";

/** The race, and who the story is about: `hero` is the story's driver, `rival` the one they race, `also` others named on the strips,
 *  `sky` the circuit from above. */
type Cast = { hero: string; rival: string; also: string[]; slug?: string; sky?: Story["sky"] };
const Ctx = createContext<(Race & Cast) | null>(null);

export function RaceProvider({ data, cast, children }: { data: RaceData; cast: Cast; children: React.ReactNode }) {
  const value = useMemo(() => ({ ...makeRace(data), ...cast }), [data, cast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useRace = () => {
  const r = useContext(Ctx);
  if (!r) throw new Error("A scene needs a RaceProvider above it");
  return r;
};
