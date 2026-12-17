import type { Frame, Pic, Story } from "@/lib/story";

/** Everything that is only true of this race: the words, the pictures, and the scenes in their order.
 *  Numbers on screen come from race.json; numbers written into sentences here were read from it (see the notes at the end). */

const at = (file: string) => `/races/2026-monza/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });

/** The aerial photographs were generated from diagrams drawn in track metres (design/shots/make_refs.py),
 *  so the same frame puts data on them. Monza runs clockwise: seen from above, cars leave the grid towards the left. */
const circuit: Frame = { center: [478, 505], width: 2410, turn: 90 };
const pitEntry: Frame = { center: [-128, -180], width: 580, turn: 90 };

export const story: Story = {
  slug: "2026-monza",
  title: "Race Story: Monza 2026",
  description: "How Kimi Antonelli won the 2026 Italian Grand Prix from nineteenth on the grid, told with the race's own timing data.",
  share: { src: at("share.jpg"), alt: "A racing car far down a forest straight in low sun, with the words Nineteenth to first" },
  hero: "ANT", rival: "RUS", also: ["VER"],
  card: {
    pic: pic("straight", "A racing car far down a forest straight in low sun", { focus: "86% 50%" }),
    title: "Nineteenth to first",
    text: "Kimi Antonelli started near the back and won. His teammate started on the front row in the same car.",
  },
  replay: { frame: circuit, pic: pic("monza-circuit", "The Monza circuit from above, set in the trees of the royal park") },
  blocks: [
    { type: "still", pic: filmed("straight", "A racing car far down a forest straight in low sun", { focus: "86% 50%" }), title: "Nineteenth to first",
      text: "Kimi Antonelli started the 2026 Italian Grand Prix near the back, and won it. Scroll to see how." },
    { type: "steps", title: "The race in five steps" },

    { type: "chapter", id: "grid", nav: "Start", step: "The start",
      summary: "Antonelli starts 19th out of 22. His teammate George Russell has the same car and starts on the front row.",
      blocks: [
        { type: "still", stack: true, pic: filmed("onboard", "View from above the driver's helmet at the back of the starting grid"), title: "The view from nineteenth",
          text: "Monza, Italy, 6 September 2026. Antonelli has 53 laps, and 18 cars in front of him." },
        { type: "start", pic: { src: at("shots/monza-circuit.jpg"), alt: "The Monza circuit from above, set in the trees of the royal park" }, frame: circuit,
          headings: ["Nineteenth", "Fourteenth", "Twelfth"],
          texts: [
            "There are 22 cars, and Antonelli starts 19th. His teammate George Russell starts on the front row, in the same car. He is the one to beat.",
            "He passes five cars on the first lap.",
            "He is twelfth after two laps. Russell now leads the race, 7.0 seconds ahead of him.",
          ] },
      ] },

    { type: "chapter", id: "red-flag", nav: "Restart", step: "The restart",
      summary: "A crash stops the race on lap 3. The teams change tyres, and everyone lines up to start again.",
      blocks: [
        { type: "still", pic: filmed("grid-restart", "The field lined up on the grid for the restart, three of the five start lights lit"), title: "The restart",
          text: "Charles Leclerc goes off at Parabolica, the last corner, and a red flag stops the race. The teams change tyres while they wait. Then all the cars line up and start again." },
        { type: "tyres", title: "The same car, opposite tyres", before: 3, after: 4, drivers: ["ANT", "RUS", "VER"],
          text: "Hard tyres are slower but last longer. Medium tyres are faster but wear out sooner. Antonelli changes to medium. Russell changes to hard, and will use that one set for the remaining 50 laps." },
      ] },

    { type: "chapter", id: "climb", nav: "Climb", step: "The climb",
      summary: "Antonelli passes car after car and takes the lead on lap 18.",
      blocks: [
        { type: "shots", title: "Twelfth to the lead in thirteen laps", shots: [
          { pic: filmed("pass", "Two cars side by side on a straight, seen from a helicopter"), title: "Lap 16, past Verstappen", text: "Now he is second, ten laps after the restart." },
          { pic: filmed("lap6", "The whole field folding into the first chicane, a silver car leading"), title: "Lap 6, the restart", text: "He jumps from twelfth into the top eight." },
          { pic: filmed("lead", "Three cars nose to tail over a red, white and green kerb"), title: "Lap 18, past Russell", text: "Now he leads. They swap places five more times, and by lap 23 Russell is back in front." },
        ] },
        { type: "climb", from: 6, to: 18, span: 8,
          lanes: { ANT: -1, RUS: 1, VER: 0, PIA: 1, GAS: 1, LIN: 1, TSU: 1, BOR: -1, LAW: -1, OCO: 1, PER: -1, STR: 1, ALO: -1 },
          beats: [
            [6, "The second start goes well. He jumps from twelfth into the top eight."],
            [7, "He passes Norris and Lindblad for sixth."],
            [10, "He passes Gasly, who started the race in first, for fifth."],
            [12, "He passes Hamilton for fourth."],
            [13, "He passes Piastri for third."],
            [16, "He passes Verstappen for second."],
            [18, "He passes Russell. Antonelli leads the race."],
          ] },
      ] },

    { type: "chapter", id: "pit", nav: "Pit stop", step: "The pit stop",
      summary: "On lap 28 he stops for new tyres and drops to sixth. Russell does not stop, and leads.",
      blocks: [
        { type: "pinned", frame: pitEntry, title: "One stops, one stays out",
          pic: { src: at("shots/monza-pit-entry.jpg"), alt: "The pit entry at Monza from above: one car has turned into the pit lane, one is ahead on the track, one is behind" },
          text: "Lap 28. A car has stopped on track, so everyone has to slow down. That makes it a cheap moment to change tyres. Russell has just passed the turn into the pits. Antonelli, 1.5 seconds behind, has not.",
          // Where each car is, in metres, the moment Antonelli crosses the pit entry line (FastF1 position data)
          pins: [
            { code: "RUS", at: [-139, -89], side: "up", back: true, title: "Russell stays out", text: "86 metres ahead" },
            { code: "ANT", at: [-133, -175], side: "down", title: "Antonelli turns in", text: "He goes in for new tyres" },
            { code: "VER", at: [-148, -229], side: "up", title: "Verstappen", text: "Follows him in" },
          ] },
        { type: "slider", title: "What the stop cost", from: 26, to: 32, start: 27, span: 24,
          lanes: { ANT: -1, RUS: 1, VER: 0, NOR: 1, PIA: 1, HAM: -1, GAS: 1 },
          texts: [
            "The stop cost Antonelli 13.7 seconds and dropped him from second to sixth. At full race speed it costs far more. Alex Albon stopped on lap 46 and lost between 25 and 32 seconds, depending on how it is measured.",
            "Of the top eight, only Antonelli and Verstappen stopped. Drag the slider to see the order before and after.",
          ],
          shot: { pic: filmed("pitstop", "A pit crew around a car, seen from above"), title: "Lap 28", text: "Antonelli gets new medium tyres." } },
      ] },

    { type: "chapter", id: "chase", nav: "Chase", step: "The chase",
      summary: "On newer tyres Antonelli is faster. He catches Russell three laps from the end, and wins.",
      blocks: [
        { type: "still", pic: filmed("chase", "Two identical cars nose to tail between the trees", { focus: "66% 50%" }), title: "The chase",
          text: "Russell leads on old tyres. Antonelli is behind him on new ones." },
        { type: "chase", from: 29, ahead: -7, behind: 18, most: -5, least: 15, lines: [15, 10, 5], ticks: [35, 40, 45], sides: [34, 40], guessUntil: 47,
          ask: "Can he catch Russell?",
          intro: "Antonelli is 14.3 seconds behind, with 24 laps to go. Drag his car to the finish line. Take it up to Russell if you think he catches him, and above if you think he wins.",
          beats: [
            [29, "Antonelli is back on track in sixth, on new tyres. Russell has had his since the restart."],
            [37, "He has passed the four cars between them. Only Russell is left."],
            [41, "Russell is not slowing down. Antonelli is faster, by 0.72 seconds a lap on average."],
            [48, "Almost there. A quarter of a second between them."],
            [49, "Antonelli goes off the track at the first corner and loses 0.6 seconds."],
            [50, "He gets past, with three laps to go."],
            [53, "He wins by 3.9 seconds."],
          ],
          passed: "Your guess: he passes Russell on lap {lap}.",
          stayed: "Your guess: Russell stays in front.",
          end: "He passed Russell on lap 50 and won by 3.9 seconds.",
          saidLap: "You said lap {lap}.",
          saidStayed: "You said Russell would stay in front.",
          chart: "Gap between Antonelli and Russell, shrinking from 14.3 seconds on lap 29 to zero on lap 50" },
        { type: "lap", pic: { src: at("shots/monza-circuit.jpg"), alt: "The Monza circuit from above, with the corners marked as the car reaches them" }, frame: circuit,
          title: "Faster in the corners", label: "One lap, average of laps {from} to {to}", low: -0.16, high: 0.82, mark: 0.6,
          first: "Both have the accelerator all the way down. Here Russell is slightly quicker.",
          lost: "Full speed again. Russell wins a little back.",
          even: "Full speed again. Nothing changes between them.",
          corner: "{corner}. Antonelli goes through faster and gains {gain} seconds.",
          end: "That is 0.7 seconds a lap. His tyres are 25 laps newer, so they grip the road better. Grip counts in corners. On straights it hardly matters.",
          chart: "Time Antonelli gains on Russell over one lap. It rises in each corner, falls slightly on the straights, and ends at 0.69 seconds" },
        { type: "duel", cut: 0.53, tries: [
          { clip: "corner", pic: pic("first-corner", "The first corner from above, with an escape road that carries straight on"), zoom: 1.4, car: 92, title: "The first try",
            beats: [
              [0, "Antonelli has caught Russell. He draws level as they brake for the first corner."],
              [0.3, "He misses the corner and leaves the track. Race control cancels his lap time."],
              [0.52, "He comes back on 13 metres in front. But a place gained off the track does not count. He slows down."],
              [0.8, "Russell goes past and leads again."],
            ] },
          { clip: "straight", pic: pic("back-straight", "A straight through the forest from above"), zoom: 1.5, car: 72, title: "The second try",
            beats: [
              [0, "One lap later, on a long straight. Antonelli is 13 metres behind, and gaining speed faster."],
              [0.47, "This time he stays on the track. He drives past at 314 km/h, 26 faster than Russell, and takes the lead for good."],
            ] },
        ] },
      ] },

    { type: "still", pic: filmed("finish", "A lone car approaching the chequered flag", { focus: "78% 50%" }), title: "Antonelli wins",
      text: "He finishes 3.857 seconds ahead of Russell. Verstappen is third." },
    { type: "result", title: "The final result", link: { href: "/2026-monza/replay?driver=ANT", label: "Watch any driver's race" } },
    { type: "statement", text: "Russell never slowed down. Antonelli changed tyres when it cost the least, and the new ones made him faster." },
    { type: "notes", title: "What is measured, and what is not", notes: [
      { title: "Measured", text: "Positions, gaps, lap times, tyres and car locations come from Formula 1 timing data, read with FastF1. Between lap ends, gaps are drawn as a straight line. Speed, accelerator and brake come from the cars, about four times a second. The average lap uses laps 38 to 45, when Antonelli was not yet close enough for Russell to hold him up. Corner 3 is taken at full speed, so it counts as a straight." },
      { title: "Estimated", text: "How much Antonelli saved by stopping while the others had to drive slowly (a virtual safety car) rests on one comparison, Albon’s stop on lap 46. In the two tries, each car’s place is worked out from its speed and position, and agrees with the official timing to within 3 metres. The data does not record which side of the track a car is on, so that part, and the path Antonelli took off the track, is drawn. In the replay of the whole race, cars are worked out the same way, from their speed, position and lap times. They are drawn larger than they are, and the half hour the race was stopped is cut out." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The views from above were laid out from the recorded track coordinates. The sound is real, but from other races: Formula 1 cars recorded at Fuji in 2007 and Melbourne in 2012, shared freely on Freesound by Heigh-hoo and Ears68. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
