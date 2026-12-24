import { Ask, Verdict } from "./Ask";
import { Cast } from "./Cast";
import { Duel } from "./Duel";
import { Result } from "./Result";
import { Road } from "./Road";
import { Sky } from "./Sky";
import { Still } from "./Still";
import { Tyres } from "./Tyres";
import type { Block } from "@/lib/story";

/** Turns a story's list of blocks into the page, in order. */
export function Blocks({ blocks }: { blocks: Block[] }) {
  // Only the first pinned scene says how it works
  const pinned = blocks.findIndex((b) => b.type === "sky" && b.len);
  return blocks.map((b, i) => {
    const key = `${b.type}-${i}`;
    switch (b.type) {
      case "sky": return <Sky key={key} c={b} first={i === 0} hint={i === pinned} />;
      case "still": return <Still key={key} pic={b.pic} title={b.title} text={b.text} high={b.high} big={b.key}>{b.verdict && <Verdict {...b.verdict} />}</Still>;
      case "cast": return <Cast key={key} {...b} />;
      case "ask": return <Still key={key} pic={b.pic} title={b.title} text={b.text} high={b.high}><Ask yes={b.yes} no={b.no} /></Still>;
      case "road": return <Road key={key} {...b} />;
      case "tyres": return <Tyres key={key} {...b} />;
      case "duel": return <Duel key={key} {...b} />;
      case "result": return <Result key={key} {...b} />;
    }
  });
}
