import Image from "next/image";
import { Film } from "./Film";
import type { Pic } from "@/lib/story";

/** Without a picture the title sits on the black ground, for a story whose pictures are not made yet. */
export function Still({ pic, title, text, first, stack, link }: { pic?: Pic; title: string; text?: string; first?: boolean; stack?: boolean; link?: { href: string; label: string } }) {
  const H = first ? "h1" : "h2";
  return (
    <section className={["still", first && "first", stack && "stack", !pic && "bare"].filter(Boolean).join(" ")}>
      {pic && <Image src={pic.src} alt={pic.alt} fill sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" preload={first} style={{ objectPosition: pic.focus }} />}
      {pic?.film && <div className="film-box" style={{ "--focus": pic.focus } as React.CSSProperties}><Film name={pic.film} lead /></div>}
      <div className="copy"><div className="wrap">
        <H className="display">{title}</H>
        {link ? <div className="aside">{text && <p>{text}</p>}<a className="btn" href={link.href}>{link.label}</a></div> : text && <p>{text}</p>}
      </div></div>
    </section>
  );
}

export function Shot({ pic, title, text }: { pic: Pic; title: string; text: string }) {
  return (
    <article className="shot">
      <div className="pic"><Image src={pic.src} alt={pic.alt} fill sizes="(max-width: 767px) 100vw, 66vw" />{pic.film && <Film name={pic.film} />}</div>
      <h3 className="card-title">{title}</h3>
      <p>{text}</p>
    </article>
  );
}
