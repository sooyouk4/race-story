import { Back, type Way } from "./Back";

/** The bar along the top of a page that has no chapters: the way back on the left, the way home in the middle, and a way on at the right. */
export function Bar({ back, from, children }: { back: Way; from?: Way[]; children?: React.ReactNode }) {
  return (
    <header className="nav solid">
      <nav className="wrap three" aria-label="Site">
        <Back {...back} from={from} />
        <a className="mark" href="/">Race Story</a>
        <div className="nav-links">{children}</div>
      </nav>
    </header>
  );
}
