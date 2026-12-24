const HOW: [string, string][] = [
  ["The numbers", "Every place, gap and lap time is from Formula 1’s own timing, read with the open FastF1 library. Nothing is made up."],
  ["The cars on the map", "Each car is drawn where the timing recorded it. In a race where most positions are missing, cars are placed from their lap times, and the replay says so."],
  ["The check", "A script reads every sentence about every driver and compares it with the official place at the end of each lap."],
  ["The pictures", "The opening film is my own, from the grandstand in Las Vegas. The pictures and films of cars in the stories are generated, and show no real team or driver."],
];

export function Footer() {
  return (
    <footer className="foot small"><div className="wrap">
      <span>Race Story by Sooyoung Kim</span>
      <span>Unofficial. Not associated with Formula 1, the FIA or any team.</span>
      <details className="foot-how">
        <summary>How it works</summary>
        <dl>{HOW.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
      </details>
    </div></footer>
  );
}
