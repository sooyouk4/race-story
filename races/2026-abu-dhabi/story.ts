import type { Pic, Story } from "@/lib/story";
import { fitFrame } from "@/lib/story";
import data from "./race.json";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-abu-dhabi/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });
const opening = pic("open", "A dark blue car close behind an orange car at dusk, palm trees and boats behind", { focus: "80% 50%" });

export const story: Story = {
  replay: { frame: fitFrame(data.track.outline as [number, number][]) },
  slug: "2026-abu-dhabi",
  title: "Race Story: Abu Dhabi 2026",
  description: "How Max Verstappen won the last race of 2026 with a pass one lap from the end, told with the race's own timing data.",
  share: { src: at("share.jpg"), alt: "A dark blue car close behind an orange car at dusk, with the words One pass to win" },
  hero: "VER", rival: "PIA", also: ["ANT", "NOR", "RUS"],
  card: {
    pic: opening,
    title: "One pass to win",
    text: "Max Verstappen stopped for tyres twice and fell to eighth. With two laps to go, only Oscar Piastri was left in front.",
  },
  sky: { pic: pic("sky", "The Yas Marina circuit in Abu Dhabi at dusk from above, beside the sea and a harbour", { halves: true }), frame: { center: [-65.4, 594.5], width: 2912.3, turn: 90 } },
  blocks: [
    { type: "sky", film: filmed("hero", "A dark blue car right behind an orange car at dusk, sparks between them, a harbour behind", { silent: true, focus: "65% 50%" }), title: "One pass to win", car: { code: "VER", at: [522, -535], text: "Lap 57 of 58" },
      text: "Abu Dhabi, December 2026, the last race of the year. Max Verstappen takes the lead here, with one lap left to drive." },
    { type: "cast", people: [
      { code: "VER", number: "4", text: "Where he starts. The story follows him. Look for his name in this colour." },
      { code: "PIA", number: "5", text: "Starts right behind him. At the end, the one car left to pass." },
    ] },
    { type: "sky", show: "start", len: 4, from: 0, to: 92, zoom: [2.6, 2.6], title: "Fourth to second in one lap",
      beats: [
        [0, "The start. Verstappen is fourth, and Piastri right behind him."],
        [8, "He is already past one car."],
        [30, "The long straight. Two left in front."],
        [76, "And past another, near the end of the lap."],
        [88, "One lap done. He is second, and Piastri is fifth."],
      ] },
    { type: "sky", show: "climb", place: true, len: 3, from: 1, to: 33.9, title: "Two stops against one",
      beats: [
        [1, "Verstappen will stop for tyres twice, Piastri once. For 14 laps he is second, behind Kimi Antonelli."],
        [14, "Lap 14: he stops for new tyres, and comes back ninth."],
        [15.05, "The cars in front stop too, one after another. Piastri does not."],
        [18.5, "So from lap 19 Piastri leads the race, on the tyres he started with."],
        [21, "Verstappen is back up to third."],
        [31.5, "Lap 32: second, nine seconds behind Piastri."],
      ] },
    { type: "still", pic: filmed("pitstop", "A pit stop at night, seen over the shoulder of a mechanic: a wheel of a dark blue car is off", { silent: true, focus: "66% 50%" }), title: "Lap 34: second to eighth",
      text: "Both stop on the same lap: Verstappen for the second time, Piastri for the first. Verstappen comes back eighth, Piastri third. But Verstappen’s new tyres are the softer, faster kind." },
    { type: "sky", show: "gap", place: true, len: 4.4, from: 35, to: 56, zoom: [1, 2.4], title: "{gap} metres behind",
      beats: [
        [35, "Each time Piastri crosses the line, this is how far away Verstappen is."],
        [38, "Some of the cars between them still have to stop, so he moves up."],
        [41, "He passes Russell."],
        [44, "Closer on almost every lap."],
        [49, "He passes Antonelli. Two orange cars are left, Lando Norris and Piastri."],
        [51.5, "In front, Piastri takes first place from Norris."],
        [53, "He passes Norris too. Only Piastri is left."],
        [55, "Less than a second now. But Piastri does not let him past."],
      ] },
    { type: "ask", pic: filmed("open", "A dark blue car close behind an orange car at dusk, palm trees and boats behind", { focus: "80% 50%" }), title: "Who wins the last race?",
      text: "Two laps left in the race, and in the year. Verstappen is 0.9 seconds behind Piastri.", yes: "Verstappen", no: "Piastri" },
    { type: "duel", cut: 0, tries: [
      { clip: "straight", pic: pic("last-pass", "A long straight into a tight left-hand bend beside a harbour, from above", { halves: true }), zoom: 2.6, car: 92, title: "Almost 30 km/h faster",
        beats: [
          [0, "The lap before last, on a long straight. Verstappen is gaining."],
          [0.22, "Every second he is about eight metres closer."],
          [0.37, "Both of them brake for the corner."],
          [0.54, "He goes past into the corner, and leads the race."],
        ] },
    ], verdict: { yes: "You picked Verstappen. He leads for the last two laps.", no: "You picked Piastri. He was first until this corner." } },
    { type: "result", cars: 5, title: "First by 1.7 seconds", text: "Verstappen led two laps of this race, the last two.", notes: [
      { title: "Measured", text: "Positions, gaps, tyres, speeds and car locations come from Formula 1 timing data, read with FastF1. The metres between the two cars are worked out from where each one was when Piastri crossed the line. Between those moments they change in a straight line. How far apart they were in the last pass agrees with the official times to about a tenth of a second." },
      { title: "Drawn", text: "The cars are larger than they are. On the first lap they are where they were recorded. On the map of laps 2 to 34 his car drives only one lap: the dots are where he passed, but the car is not where he was at that moment. The data does not record which side of the track a car is on, so in the last pass that part is drawn." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The view from above was generated from a diagram of the recorded track, so the road is where it really is, but the buildings, trees and water around it are not exact. The sound is real, but from another race: Formula 1 cars recorded at Fuji in 2007, shared freely on Freesound by Heigh-hoo. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
