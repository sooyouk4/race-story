"use client";
import { useEffect, useRef, useState } from "react";

/** The bar along the top: the name of the series, which leads to every story, and this story's chapters.
 *  `late` leaves the name out until the page's opening has brought it there. */
export function Nav({ chapters, late }: { chapters: [id: string, name: string][]; late?: boolean }) {
  const [solid, setSolid] = useState(false);
  const [here, setHere] = useState("");
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const read = () => {
      setSolid(window.scrollY > window.innerHeight - 56);
      const passed = chapters.filter(([id]) => document.getElementById(id)!.getBoundingClientRect().top < window.innerHeight / 2);
      setHere(passed.at(-1)?.[0] ?? "");
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [chapters]);
  const links = chapters.map(([id, name]) => (
    <li key={id}>
      <a href={`#${id}`} aria-current={here === id ? "true" : undefined} onClick={() => menu.current?.removeAttribute("open")}>{name}</a>
    </li>
  ));
  return (
    <header className={solid ? "nav solid" : "nav"}>
      <nav className="wrap" aria-label="Chapters">
        <a className="mark" href="/" style={late && !solid ? { visibility: "hidden" } : undefined}>Race Story</a>
        {links.length > 0 && <>
          <ul className="links">{links}</ul>
          <details ref={menu}><summary>Menu</summary><ul>{links}</ul></details>
        </>}
      </nav>
    </header>
  );
}
