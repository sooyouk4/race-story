import { useSyncExternalStore } from "react";

/** One setting for every film on the page: whether they run, and whether they are heard. */
type Setting = { playing: boolean; sound: boolean };
const initial: Setting = { playing: true, sound: false };
let now = initial;
const listeners = new Set<() => void>();

export function setFilms(next: Partial<Setting>) {
  now = { ...now, ...next };
  listeners.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  // Someone who asked their device for less motion starts with the films stopped, and can still press Play
  if (listeners.size === 0 && now === initial && window.matchMedia("(prefers-reduced-motion: reduce)").matches) now = { playing: false, sound: false };
  listeners.add(f);
  return () => { listeners.delete(f); };
};

export const useFilms = () => useSyncExternalStore(subscribe, () => now, () => initial);
