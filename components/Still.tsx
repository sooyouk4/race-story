import Image from "next/image";
import { Film } from "./Film";
import type { Pic } from "@/lib/story";

/** A photograph or a film across the screen. The words stand at the bottom, or at the top with `high`. The title is large only when the screen is the turning point (`big`). With a `link` they are side by side. */
export function Still({ pic, title, text, high, big, link, children }: { pic: Pic; title: string; text?: string; high?: boolean; big?: boolean; link?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <section className={high ? "still high" : "still"}>
      <Image src={pic.src} alt={pic.alt} fill sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" style={{ objectPosition: pic.focus }} />
      {pic.film && <div className="film-box" style={{ "--focus": pic.focus } as React.CSSProperties}><Film name={pic.film} lead silent={pic.silent} /></div>}
      <div className="copy"><div className={link ? "wrap" : "wrap stack"}>
        <h2 className={big ? "display" : "sub"}>{title}</h2>
        {link ? <div className="aside">{text && <p>{text}</p>}<a className="btn" href={link.href}>{link.label}</a></div> : text && <p>{text}</p>}
        {children}
      </div></div>
    </section>
  );
}
