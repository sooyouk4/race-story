import type { Pic, Story } from "@/lib/story";
import { fitFrame } from "@/lib/story";
import data from "./race.json";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-las-vegas/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });
const opening = pic("open", "A line of cars on a city street at night, seen from a balcony, a dark blue one in front", { focus: "80% 50%" });

export const story: Story = {
  replay: { frame: fitFrame(data.track.outline as [number, number][]) },
  slug: "2026-las-vegas",
  title: "Race Story: Las Vegas 2026",
  description: "Why the 2026 Las Vegas Grand Prix had 352 overtakes, more than any race before it, told with the race's own timing data.",
  share: { src: at("share.jpg"), alt: "A dark blue car leads a line of cars at night, with the words 352 overtakes" },
  hero: "VER", rival: "RUS", also: ["ANT", "NOR", "PIA"],
  card: {
    pic: opening,
    title: "352 overtakes",
    text: "No Formula 1 race has ever had more. Max Verstappen lost first place 16 times, and won.",
  },
  sky: { pic: pic("sky", "Las Vegas at night from above, the race track running through its lit streets", { halves: true }), frame: { center: [-373.1, 1125], width: 3440, turn: 90 } },
  blocks: [
    { type: "sky", show: "overtakes", film: filmed("hero", "Five racing cars two and three abreast on a city street at night, seen through a fence", { silent: true, focus: "62% 50%" }), title: "352 overtakes",
      text: "Las Vegas, November 2026. No Formula 1 race has ever had more. Every streak of light on the road is one of them." },
    { type: "sky", show: "overtakes", len: 2.6, from: 0, to: 1, zoom: [1, 1.8], look: [150, -60], title: "{count} in the first lap",
      text: "Most of them in the first corners, before the cars have spread out." },
    { type: "cast", people: [
      { code: "VER", number: "1", text: "Where he starts. The story follows him. Look for his name in this colour." },
      { code: "RUS", number: "2", text: "Starts right behind him." },
    ] },
    { type: "sky", show: "first", len: 2.4, from: 1, to: 13.7, title: "Times he lost first place",
      beats: [
        [1, "Only the fights for first place now. White is where Verstappen loses it, blue is where he takes it back."],
        [1.77, "Lap 2. Russell goes past him. Before the lap is over, Verstappen is first again."],
        [7.76, "Lap 8. Isack Hadjar takes it this time, and loses it again a few seconds later."],
        [9.76, "Lap 10. Russell again, at the same place."],
      ] },
    { type: "duel", cut: 0.52, tries: [
      { clip: "strip", pic: pic("strip", "A long straight city street at night from above, hotels and pools on both sides", { halves: true }), zoom: 2.6, car: 86, title: "Russell, 35 km/h faster",
        beats: [
          [0, "Lap 14, the longest straight. Verstappen leads, and Russell is right behind him."],
          [0.25, "Being behind helps here. The car in front pushes the air aside, and the one behind may use extra electric power."],
          [0.67, "Russell goes past, and leads the race."],
        ] },
      { clip: "back", pic: pic("back", "A city street at night from above, bending left at its end", { halves: true }), zoom: 2.6, car: 86, title: "Verstappen, 26 km/h faster",
        beats: [
          [0, "The next straight. Now Russell is the one in front."],
          [0.35, "So now it is Verstappen who has the advantage."],
          [0.67, "He goes past, and leads again. Russell was first for 17 seconds."],
        ] },
    ] },
    { type: "sky", show: "first", len: 3.2, from: 14, to: 38, title: "Times he lost first place",
      beats: [
        [14, "Almost all of it happens on these two straights."],
        [16.8, "Laps 17 and 18: Russell twice more. Verstappen takes it back both times."],
        [18.95, "Lap 19. The race is slowed down for six laps, and nobody may overtake."],
        [27.5, "They may overtake again, and Russell does. Then once more, three laps later."],
        [33.76, "Lap 34. Lando Norris takes it for a moment too."],
        [35.99, "Russell, twice in two laps."],
        [37.1, "Lap 38. He has lost first place 11 times, and taken it back 11 times."],
      ] },
    { type: "ask", pic: filmed("open", "A line of cars on a city street at night, seen from a balcony, a dark blue one in front", { focus: "80% 50%" }), title: "How many more times?",
      text: "Twelve laps left. Verstappen is first, and Kimi Antonelli is right behind him. How many more times will he lose first place?", yes: "Twice at most", no: "More than twice" },
    { type: "still", high: true, pic: filmed("finish", "A dark blue car crosses the finish line at night, an orange car behind it"), title: "Five times in nine laps",
      text: "Antonelli takes first place from him five times, and each time Verstappen takes it back. Verstappen crosses the line first.",
      verdict: { yes: "You said twice at most. It was five times.", no: "You said more than twice. It was five times." } },
    { type: "result", cars: 5, title: "First by 0.6 seconds", text: "Oscar Piastri, in third, started 17th.", notes: [
      { title: "Counted", text: "352 overtakes is the number reported by Formula 1, and the press compared it with 186 at the rainy 2023 Dutch Grand Prix, the record until then. I could not find a description of how Formula 1 counts, and some reporters think the real number is lower. The map has 283: the places that changed in the live timing, stayed changed for two seconds, and could be found on the track. Places won while a car was changing tyres or behind the safety car are left out. The map counts first place changing hands 32 times, and Formula 1 35 times." },
      { title: "Measured", text: "Positions, gaps, speeds and car locations come from Formula 1 timing data, read with FastF1. Where two cars were level is worked out from their speeds and locations, and on lap 14 it agrees with the official times to within 0.2 seconds." },
      { title: "Drawn", text: "Each light ends where the car went past. Where several lie on the same part of the road, they are drawn side by side. The data does not record which side of the track a car is on, so in the two overtakes seen from above that part is drawn, and the cars are larger than they are." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The view from above was generated from a diagram of the recorded track, so the road is where it really is, but the buildings, trees and water around it are not exact. The sound is real, but from another race: Formula 1 cars recorded at Fuji in 2007, shared freely on Freesound by Heigh-hoo. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
