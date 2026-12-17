import { Chase } from "./Chase";
import { Climb } from "./Climb";
import { Duel } from "./Duel";
import { Lap } from "./Lap";
import { Pinned } from "./Pinned";
import { Result } from "./Result";
import { Slider } from "./Slider";
import { StartMap } from "./StartMap";
import { Shot, Still } from "./Still";
import { Focus } from "./Focus";
import { Shrink } from "./Shrink";
import { Tyres } from "./Tyres";
import type { Block } from "@/lib/story";

type Chapter = Extract<Block, { type: "chapter" }>;
export const chaptersOf = (blocks: Block[]) => blocks.filter((b): b is Chapter => b.type === "chapter");

/** Turns a story's list of blocks into the page, in order. `all` is the whole story, for the numbered steps. */
export function Blocks({ blocks, all, first = 0 }: { blocks: Block[]; all: Block[]; first?: number }) {
  return blocks.map((b, i) => {
    const key = `${b.type}-${i}`;
    switch (b.type) {
      case "still": {
        const opening = first === 0 && i === 0;
        const still = <Still key={key} pic={b.pic} title={b.title} text={b.text} stack={b.stack} first={opening} />;
        return opening && b.pic ? <Shrink key={key}>{still}</Shrink> : still;
      }
      case "steps": return (
        <section key={key} className="wrap block">
          <h2 className="heading" style={{ marginBottom: 48 }}>{b.title}</h2>
          <ol className="steps">
            {chaptersOf(all).map((c, n) => (
              <li key={c.id}><a href={`#${c.id}`}><span className="num">{n + 1}</span><h3 className="card-title">{c.step}</h3><p>{c.summary}</p></a></li>
            ))}
          </ol>
        </section>
      );
      case "start": return <StartMap key={key} {...b} />;
      case "tyres": return <Tyres key={key} {...b} />;
      case "shots": return (
        <section key={key} className="wrap block">
          <h2 className="heading" style={{ marginBottom: 48 }}>{b.title}</h2>
          <div className="mag">{b.shots.map((s) => <Shot key={s.pic.src} {...s} />)}</div>
        </section>
      );
      case "climb": return <Climb key={key} {...b} />;
      case "pinned": return <Pinned key={key} {...b} />;
      case "slider": return (
        <section key={key} className="wrap block split">
          <div>
            <h2 className="heading">{b.title}</h2>
            {b.texts.map((t) => <p key={t} className="quiet">{t}</p>)}
            {b.shot && <div className="shot" style={{ marginTop: 32 }}><Shot {...b.shot} /></div>}
          </div>
          <Slider from={b.from} to={b.to} start={b.start} span={b.span} lanes={b.lanes} />
        </section>
      );
      case "chase": return <Chase key={key} {...b} />;
      case "lap": return <Lap key={key} {...b} />;
      case "duel": return <Duel key={key} {...b} />;
      case "result": return <Result key={key} title={b.title} link={b.link} />;
      case "statement": return <section key={key} className="wrap statement"><Focus text={b.text} /></section>;
      case "notes": return (
        <section key={key} className="light">
          <div className="wrap block split">
            <h2 className="heading">{b.title}</h2>
            <div className="notes">{b.notes.map((n) => <div key={n.title}><h3 className="card-title">{n.title}</h3><p>{n.text}</p></div>)}</div>
          </div>
        </section>
      );
      case "chapter": return <div key={key} id={b.id}><Blocks blocks={b.blocks} all={all} first={first + i + 1} /></div>;
    }
  });
}
