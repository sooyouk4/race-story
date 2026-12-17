import { useSyncExternalStore } from "react";

/** The reader's answer to the story's question, asked in one scene and answered in a later one. */
export type Guess = "yes" | "no";
let now: Guess | null = null;
const listeners = new Set<() => void>();

export function setGuess(g: Guess) { now = g; listeners.forEach((f) => f()); }

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useGuess = () => useSyncExternalStore(subscribe, () => now, () => null);
