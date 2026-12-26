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
    pic: pic("straight", "A racing car far down a forest straight in low sun", { focus: "68% 50%" }),
    title: "Nineteenth to first",
    text: "Kimi Antonelli started near the back and won. His teammate started on the front row in the same car.",
  },
  replay: { frame: circuit, pic: pic("monza-circuit", "The Monza circuit from above, set in the trees of the royal park") },
  sky: { pic: pic("sky", "The Monza circuit from above, set in the trees of the royal park", { halves: true }), frame: { center: [283, 853.2], width: 3724.4, turn: 90 } },
  blocks: [
    { type: "sky", film: filmed("hero", "A silver and teal racing car alone on the last row of the grid, the other cars far ahead under the start lights", { silent: true, focus: "66% 50%" }), title: "19th to 1st", car: { code: "ANT", at: [-21, 12], text: "Antonelli, 19th" },
      text: "Monza, Italy, September 2026. Kimi Antonelli starts near the back, with 18 cars in front of him and 53 laps to pass them." },
    { type: "cast", people: [
      { code: "ANT", number: "19", text: "Where he starts. The story follows him. Look for his name in this colour." },
      { code: "RUS", number: "2", text: "Where his teammate starts, in the same car." },
    ] },
    { type: "sky", show: "climb", place: true, len: 2.6, from: 0, to: 1, zoom: [1, 1.7], look: [160, 330], title: "Five places in one lap",
      text: "Each dot is where he goes past a car." },
    { type: "sky", show: "climb", place: true, len: 3.6, from: 1, to: 18, title: "{count} cars passed",
      beats: [
        [1, "Lap 2. One car is out, and the race is stopped."],
        [2.4, "Half an hour later they line up and start again."],
        [5.3, "The second start goes well for him too: four more places in one lap."],
        [9.82, "Past Pierre Gasly, who started first."],
        [12.18, "Third. Two cars are left in front of him."],
        [15.32, "Past Max Verstappen. Only his teammate is in front now."],
        [17.09, "He goes past Russell, and leads the race. He started 19th."],
      ] },
    { type: "sky", show: "climb", place: true, len: 2.2, from: 18, to: 27.9, title: "Three passes on his teammate",
      beats: [
        [18, "Russell does not let him go. In five laps Antonelli has to pass him three times."],
        [22.2, "On lap 23 Russell is in front again."],
        [24, "Second place, half a second behind. It stays like that."],
      ] },
    { type: "still", pic: filmed("pitstop", "A pit crew around a car, seen from above", { silent: true }), title: "Lap 28: second to sixth",
      text: "For two minutes every car has to drive slowly. A stop costs less time now, so Antonelli takes new tyres and drops to sixth. Russell stays out on tyres he has had since lap 4." },
    { type: "sky", show: "climb", place: true, len: 3, from: 29, to: 48, title: "{secs} seconds behind Russell",
      beats: [
        [29, "Nineteen laps to catch him. On new tyres he is about 0.7 seconds faster on every lap."],
        [29.39, "Fifth."],
        [34.22, "Third."],
        [36.05, "Second again. Only Russell is left."],
        [44, "Every lap, a little closer."],
        [47, "Russell can see him in his mirrors."],
      ] },
    { type: "ask", pic: filmed("chase", "Car 63 with car 12 right behind it, coming over a kerb towards the camera, trees and a fence behind", { focus: "28% 50%" }), title: "Can he pass Russell again?",
      text: "Lap 49 of 53. Antonelli tries to pass Russell, but goes off the track and has to give the place back. Four laps left.", yes: "Yes, in four laps", no: "No, not any more" },
    { type: "duel", cut: 0, tries: [
      { clip: "straight", pic: pic("back-straight", "A straight through the forest from above", { halves: true }), zoom: 2.2, car: 110, end: 0.78, title: "26 km/h faster",
        beats: [
          [0, "One lap later, on a long straight. Antonelli is gaining."],
          [0.47, "He drives past Russell, and leads with three laps to go."],
        ] },
    ], verdict: { yes: "You said four laps were enough. He needed one.", no: "You said he would not. It took him one more lap." } },
    { type: "result", cars: 5, title: "First by 3.9 seconds", text: "Russell drove the last 50 laps on one set of tyres. Antonelli’s were 25 laps newer.", notes: [
      { title: "Measured", text: "Positions, gaps, tyres, speeds and car locations come from Formula 1 timing data, read with FastF1. Antonelli passed cars 27 times, and the timing data can place 26 of them. On the map are the 25 before the last one. Places he gained while others changed tyres or left the race are not marked." },
      { title: "Drawn", text: "In the last pass, seen from above, the cars are larger than they are. The data does not record which side of the track a car is on, so that part is drawn. On the maps of many laps his car drives only a lap or two, and each dot appears as it drives by: the dots are where he passed, but the car is not where he was at that moment. In the replay of the whole race, the half hour the race was stopped is cut out." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The view from above was generated from a diagram of the recorded track, so the road is where it really is, but the buildings, trees and water around it are not exact. The sound is real, but from other races: Formula 1 cars recorded at Fuji in 2007 and Melbourne in 2012, shared freely on Freesound by Heigh-hoo and Ears68. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
