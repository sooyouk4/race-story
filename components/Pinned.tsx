import Image from "next/image";
import { type Block, onFrame } from "@/lib/story";

/** One place from above, with a label on each car where the timing data had it. */
export function Pinned({ pic, frame, title, text, pins }: Extract<Block, { type: "pinned" }>) {
  const map = onFrame(frame);
  const place = (at: [number, number]) => {
    const [x, y] = map(...at);
    return { left: `${(x / 1920) * 100}%`, top: `${(y / 1080) * 100}%` };
  };
  return (
    <div className="stage map static">
      <div className="frame clear">
        <Image src={pic.src} alt={pic.alt} fill sizes="100vw" />
        {pins.map((p) => (
          <div key={p.code} className={["pin-label", p.side, p.back && "back"].filter(Boolean).join(" ")} style={place(p.at)}><b>{p.title}</b><span>{p.text}</span></div>
        ))}
      </div>
      <div className="map-copy"><div className="wrap">
        <h2 className="heading">{title}</h2>
        <p>{text}</p>
      </div></div>
    </div>
  );
}
