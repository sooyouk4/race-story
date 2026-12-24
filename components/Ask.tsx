"use client";
import { type Guess, setGuess, useGuess } from "@/lib/guess";

/** The two answers to the question on the screen. */
export function Ask({ yes, no }: { yes: string; no: string }) {
  const guess = useGuess(), says = { yes, no };
  return (
    <div className="acts ask">
      {(["yes", "no"] as Guess[]).map((g) => <button key={g} className="btn" aria-pressed={guess === g} onClick={() => setGuess(g)}>{says[g]}</button>)}
    </div>
  );
}

/** What the reader's answer turned out to be. Nothing for a reader who did not answer. */
export function Verdict({ yes, no }: { yes: string; no: string }) {
  const guess = useGuess();
  return guess && <p className="verdict">{guess === "yes" ? yes : no}</p>;
}
