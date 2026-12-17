import type { Pic, Story } from "@/lib/story";
import { fitFrame } from "@/lib/story";
import data from "./race.json";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-abu-dhabi/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });
const opening = pic("open", "A dark blue car close behind an orange car at dusk, palm trees and boats behind", { focus: "68% 50%" });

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
  blocks: [
    { type: "still", pic: { ...opening, film: at("films/open") }, title: "Can he win the last race?",
      text: "Abu Dhabi, 6 December 2026. The last race of the year, 58 laps. Max Verstappen starts fourth, and Oscar Piastri starts right behind him." },
    { type: "cast", title: "Two teams, two plans", people: [
      { code: "VER", text: "The driver this story follows. Look for his name in this colour." },
      { code: "PIA", text: "The one to beat. He will change tyres once. Verstappen will do it twice." },
    ] },

    { type: "chapter", id: "start", nav: "Start", blocks: [
      { type: "road", scene: "start", land: "desert", show: "place", len: 3, from: 1, to: 2, span: 84,
        beats: [
          [0, "Three cars start in front of him."],
          [0.12, "He is already past one of them."],
          [1, "One lap done. He is second, behind Antonelli."],
          [2, "Two laps done. Piastri is still fifth."],
        ] },
    ] },

    { type: "chapter", id: "pit", nav: "Pit stops", blocks: [
      { type: "still", pic: filmed("pitstop", "A pit crew in dark blue around a dark blue car, seen from above at night", { silent: true }), title: "One stops early, one waits",
        text: "Lap 14. Verstappen stops for new tyres and drops behind. Piastri does not stop, and soon he leads the race." },
      { type: "tyres", title: "Same lap, different tyres", before: 34, after: 35, drivers: ["VER", "PIA"],
        text: "On lap 34 both of them stop. It is Verstappen’s second stop and Piastri’s only one. Soft tyres are the fastest but wear out first. Medium tyres are slower but last longer." },
    ] },

    { type: "chapter", id: "chase", nav: "Chase", blocks: [
      { type: "road", scene: "laps", land: "desert", show: "gap", len: 4.5, from: 35, to: 56, span: 10, bend: 0.6,
        lanes: { VER: -1, PIA: 1, NOR: 0, ANT: 1, RUS: 1, HAM: 0, LEC: 1, HAD: 0 },
        ask: { title: "Can he catch Piastri?", text: "By lap 35 Verstappen is eighth, 8.2 seconds behind Piastri. But he has the faster tyres, and 23 laps.",
          yes: "Yes, he can", no: "No, too far" },
        beats: [
          [35, "There are six other cars in front of him too."],
          [36, "Some of them still have to stop, so he moves up."],
          [38, "Everyone has to slow down for a moment. Then the race goes on."],
          [41, "He passes Russell. Now he is fourth."],
          [44, "He gets a little closer on almost every lap."],
          [49, "He passes Antonelli. Two orange cars are left, Norris and Piastri."],
          [52, "Norris and Piastri drive for the same team. It tells Norris to let Piastri past, and Piastri leads."],
          [53, "Verstappen passes Norris too. Only Piastri is left."],
          [55, "Less than a second now. But Piastri does not let him past."],
        ] },
      { type: "duel", cut: 0, tries: [
        { clip: "straight", pic: pic("last-pass", "A long straight into a tight left-hand bend beside a harbour, from above"), zoom: 2.6, car: 92, title: "The last chance",
          beats: [
            [0, "The lap before last, on a long straight. Verstappen is gaining."],
            [0.22, "He is almost 30 km/h faster than Piastri."],
            [0.37, "Both of them brake for the corner."],
            [0.54, "He goes past into the corner, and leads the race."],
          ] },
      ], verdict: { yes: "You said he could. You were right.", no: "You said it was too far. He did it anyway." } },
    ] },

    { type: "still", pic: filmed("finish", "A dark blue car on the main straight at dusk, the chequered flag waving and fireworks behind", { focus: "72% 50%" }), title: "From fourth to first",
      text: "Verstappen wins by 1.7 seconds. He led only the last two laps. Piastri is second, and Kimi Antonelli is third." },
    { type: "result", title: "The final result", link: { href: "/2026-abu-dhabi/replay?driver=VER", label: "Watch any driver's race" } },
    { type: "notes", title: "What is measured, and what is not", notes: [
      { title: "Measured", text: "Positions, gaps, lap times, tyres, speeds and car locations come from Formula 1 timing data, read with FastF1. Between lap ends, gaps change in a straight line. How far apart the two cars were in the last pass is worked out from their speeds and locations, and agrees with the official times to about a tenth of a second. Lando Norris and Liam Lawson have five extra seconds in their final times. Norris is still fifth." },
      { title: "Drawn", text: "On the road seen from above, the track is drawn straight and the cars larger than they are. In the chase, cars far ahead or behind are drawn closer than they were; the seconds are the real ones. The data does not record which side of the track a car is on, so that part is drawn, also in the last pass." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The view of the last pass was laid out from the recorded track. The sound is real, but from another race: Formula 1 cars recorded at Fuji in 2007, shared freely on Freesound by Heigh-hoo. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
