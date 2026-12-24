"use client";
import { useEffect, useRef, useState } from "react";
import { Back, type Way } from "./Back";

/** The bar along the top: the name of the series, which leads to every story, and this story's chapters.
 *  `few` is for a page with only a few links, which then stay out of the menu on a phone. */
export function Nav({ chapters, few, back, from }: { chapters: [id: string, name: string][]; few?: boolean; back?: Way; from?: Way[] }) {
  const [solid, setSolid] = useState(false);
  const [here, setHere] = useState("");
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const read = () => {
      // The front page's film is as tall as the screen with the phone's toolbar showing, which is shorter
      // than innerHeight once the toolbar hides: ask the film itself where it ends
      const film = document.querySelector(".opening");
      setSolid(film ? film.getBoundingClientRect().bottom < 60 : window.scrollY > window.innerHeight - 60);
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
      <nav className={back ? "wrap three" : "wrap"} aria-label="Chapters">
        {back && <Back {...back} from={from} />}
        <a className="mark" href="/">Race Story</a>
        {links.length > 0 && <>
          <ul className={few ? "links few" : "links"}>{links}</ul>
          {!few && <details ref={menu}><summary>Menu</summary><ul>{links}</ul></details>}
        </>}
      </nav>
    </header>
  );
}
