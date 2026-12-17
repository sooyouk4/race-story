import type { Frame, Pic, Story } from "@/lib/story";

/** Everything that is only true of this race: the words, the pictures, and the scenes in their order.
 *  Numbers on screen come from race.json; numbers written into sentences here were read from it (see the notes at the end). */

const at = (file: string) => `/races/2026-monza/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });

/** The aerial photograph was generated from a diagram drawn in track metres (design/shots/make_refs.py),
 *  so the same frame puts data on it. Monza runs clockwise: seen from above, cars leave the grid towards the left. */
const circuit: Frame = { center: [478, 505], width: 2410, turn: 90 };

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
    { type: "still", pic: filmed("onboard", "View from above the driver's helmet at the back of the starting grid"), title: "Can he win from 19th?",
      text: "Monza, Italy, 6 September 2026. Kimi Antonelli has 18 cars in front of him, and 53 laps to pass them." },
    { type: "cast", title: "Same team, same car", people: [
      { code: "ANT", text: "The driver this story follows. Look for his name in this colour." },
      { code: "RUS", text: "His teammate, and the one to beat." },
    ] },

    { type: "chapter", id: "start", nav: "Start",
      blocks: [
        { type: "road", scene: "start", show: "place", len: 3, from: 1, to: 2, span: 84,
          beats: [
            [0, "Every time he passes a car, he moves up one place."],
            [1, "One lap done, and he is already up five places."],
            [2, "Two laps done. Russell is now first."],
          ] },
      ] },

    { type: "chapter", id: "restart", nav: "Restart",
      blocks: [
        { type: "still", pic: filmed("grid-restart", "The field lined up on the grid for the restart, three of the five start lights lit"), title: "A crash stops the race",
          text: "Charles Leclerc goes off on lap 3. Everyone stops, then lines up and starts again." },
        { type: "tyres", title: "Same car, different tyres", before: 3, after: 4, drivers: ["ANT", "RUS"],
          text: "While they wait, the teams change tyres. Medium tyres are faster but wear out sooner. Hard tyres are slower but last longer. Russell will use his until the end." },
      ] },

    { type: "chapter", id: "climb", nav: "Climb",
      blocks: [
        { type: "road", scene: "laps", show: "place", len: 3.5, from: 6, to: 18, span: 5.2,
          lanes: { ANT: -1, RUS: 1, VER: 0, PIA: 1, HAM: 0, GAS: 1, LIN: 1, NOR: 0, TSU: 1, BOR: 0, LAW: 0, OCO: 1, PER: 0, STR: 1, ALO: 0 },
          beats: [
            [6, "The second start goes well. He was twelfth, and now he is eighth."],
            [7, "He passes two more cars."],
            [10, "He passes Gasly, who started the race first."],
            [12, "He passes Hamilton."],
            [13, "He passes Piastri."],
            [16, "He passes Verstappen. Only Russell is left."],
            [18, "He passes Russell, and leads the race."],
          ] },
      ] },

    { type: "chapter", id: "pit", nav: "Pit stop",
      blocks: [
        { type: "still", pic: filmed("pitstop", "A pit crew around a car, seen from above", { silent: true }), title: "One stops, one stays out",
          text: "Lap 28. A car has stopped on the track, so everyone has to slow down. That makes it a good moment for new tyres. Antonelli stops. Russell does not." },
      ] },

    { type: "chapter", id: "chase", nav: "Chase",
      blocks: [
        { type: "road", scene: "laps", show: "gap", len: 4, from: 29, to: 49, span: 15, bend: 0.6,
          lanes: { ANT: -1, RUS: 1, VER: 0, NOR: 1, PIA: 1, HAM: 0, GAS: 0, LIN: 1 },
          ask: { title: "Can he catch Russell?", text: "By lap 29 Antonelli is sixth, 14.3 seconds behind. But he has new tyres, and 24 laps.",
            yes: "Yes, he can", no: "No, too far" },
          beats: [
            [29, "There are four cars between him and Russell."],
            [33, "Antonelli gets closer on every lap."],
            [37, "He has passed all four. Only Russell is left."],
            [41, "His tyres are 25 laps newer. They grip the road better, so he is faster through the corners."],
            [46, "Russell can see him in his mirrors."],
            [48, "He is right behind, with five laps to go."],
            [49, "He tries to pass, but goes off the track and has to give the place back."],
          ] },
        { type: "duel", cut: 0, tries: [
          { clip: "straight", pic: pic("back-straight", "A straight through the forest from above"), zoom: 2.2, car: 110, end: 0.78, title: "One more try",
            beats: [
              [0, "One lap later, on a long straight. Antonelli is gaining."],
              [0.47, "He drives past, 26 km/h faster than Russell, and leads with three laps to go."],
            ] },
        ], verdict: { yes: "You said he could. You were right.", no: "You said it was too far. He did it anyway." } },
      ] },

    { type: "still", pic: filmed("finish", "A lone car approaching the chequered flag", { focus: "78% 50%" }), title: "From 19th to first",
      text: "Antonelli wins by 3.9 seconds. Russell never slowed down, but he never stopped for new tyres." },
    { type: "result", title: "The final result", link: { href: "/2026-monza/replay?driver=ANT", label: "Watch any driver's race" } },
    { type: "notes", title: "What is measured, and what is not", notes: [
      { title: "Measured", text: "Positions, gaps, lap times, tyres, speeds and car locations come from Formula 1 timing data, read with FastF1. Between lap ends, gaps change in a straight line. Antonelli was about 0.7 seconds a lap faster than Russell on laps 38 to 45, and gained it in the corners." },
      { title: "Drawn", text: "On the road seen from above, the track is drawn straight and the cars larger than they are. In the chase, cars far ahead are drawn closer than they were; the seconds are the real ones. The data does not record which side of the track a car is on, so that part is drawn. In the replay of the whole race, the half hour the race was stopped is cut out." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The view of the last pass was laid out from the recorded track. The sound is real, but from other races: Formula 1 cars recorded at Fuji in 2007 and Melbourne in 2012, shared freely on Freesound by Heigh-hoo and Ears68. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
