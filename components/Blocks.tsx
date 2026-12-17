import { Cast } from "./Cast";
import { Duel } from "./Duel";
import { Finish } from "./Finish";
import { Passes } from "./Passes";
import { Result } from "./Result";
import { Road } from "./Road";
import { Still } from "./Still";
import { Shrink } from "./Shrink";
import { Tyres } from "./Tyres";
import type { Block } from "@/lib/story";

type Chapter = Extract<Block, { type: "chapter" }>;
export const chaptersOf = (blocks: Block[]) => blocks.filter((b): b is Chapter => b.type === "chapter");

/** Turns a story's list of blocks into the page, in order. */
export function Blocks({ blocks, first = 0 }: { blocks: Block[]; first?: number }) {
  return blocks.map((b, i) => {
    const key = `${b.type}-${i}`;
    switch (b.type) {
      case "still": {
        const opening = first === 0 && i === 0;
        const still = <Still key={key} pic={b.pic} title={b.title} text={b.text} stack={b.stack} first={opening} />;
        return opening && b.pic ? <Shrink key={key}>{still}</Shrink> : still;
      }
      case "cast": return <Cast key={key} {...b} />;
      case "road": return <Road key={key} {...b} />;
      case "tyres": return <Tyres key={key} {...b} />;
      case "passes": return <Passes key={key} {...b} />;
      case "duel": return <Duel key={key} {...b} />;
      case "finish": return <Finish key={key} cars={b.cars} text={b.text} />;
      case "result": return <Result key={key} title={b.title} link={b.link} />;
      case "notes": return (
        <section key={key} className="light">
          <div className="wrap block split">
            <h2 className="heading">{b.title}</h2>
            <div className="notes">{b.notes.map((n) => <div key={n.title}><h3 className="card-title">{n.title}</h3><p>{n.text}</p></div>)}</div>
          </div>
        </section>
      );
      case "chapter": return <div key={key} id={b.id}><Blocks blocks={b.blocks} first={first + i + 1} /></div>;
    }
  });
}
