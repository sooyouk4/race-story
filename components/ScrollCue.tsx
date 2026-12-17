"use client";

export const ScrollArrow = () => <svg viewBox="0 0 24 24" width={24} height={24} aria-hidden><path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" /></svg>;

/** Tells the reader that the story moves by scrolling. Pressing it goes to the next part. It fades as soon as they scroll. */
export function ScrollCue() {
  const next = (e: React.MouseEvent) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (e.currentTarget.closest(".shrink") ?? e.currentTarget.closest(".still"))?.nextElementSibling?.scrollIntoView({ behavior: still ? "instant" : "smooth" });
  };
  return (
    <button className="cue" onClick={next}>
      Scroll down
      <ScrollArrow />
    </button>
  );
}
