import type { Pic, Story } from "@/lib/story";
import { fitFrame } from "@/lib/story";
import data from "./race.json";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-las-vegas/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });
const opening = pic("open", "A dark blue car leads a line of cars down a city street at night", { focus: "72% 50%" });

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
    text: "No Formula 1 race has ever had more. In Las Vegas, being in front was the hardest place to stay.",
  },
  blocks: [
    { type: "still", pic: { ...opening, film: at("films/open") }, title: "352 overtakes",
      text: "Las Vegas, USA, a Saturday night in November 2026. No Formula 1 race has ever had more. The record before it was 186." },
    { type: "cast", title: "They took first place from each other", people: [
      { code: "VER", text: "He will lose first place 16 times, and take it back 16 times. Look for his name in this colour." },
      { code: "RUS", text: "The one who takes it from him most often: nine times." },
    ] },

    { type: "chapter", id: "start", nav: "Start", blocks: [
      { type: "road", scene: "start", land: "city", show: "place", live: true, len: 3.4, from: 1, to: 2, span: 130, here: 0.64,
        beats: [
          [0, "Verstappen starts first. Russell starts beside him."],
          [0.25, "He keeps first place through the opening corners."],
          [1, "One lap done. Russell is 0.3 seconds behind."],
          [1.68, "The long straight. Russell goes past, and leads."],
          [1.95, "The next straight. Verstappen goes past, and leads again."],
        ] },
    ] },

    { type: "chapter", id: "why", nav: "Why", blocks: [
      { type: "duel", cut: 0.52, tries: [
        { clip: "strip", pic: pic("strip", "A long straight city street at night from above, hotels and pools on both sides"), zoom: 2.6, car: 86, title: "First place, lost",
          beats: [
            [0, "The longest straight. Verstappen leads, and Russell is right behind him."],
            [0.25, "Being behind helps here. The car in front pushes the air aside, and the one behind may use extra electric power."],
            [0.67, "Russell goes past, about 35 km/h faster."],
          ] },
        { clip: "back", pic: pic("back", "A city street at night from above, bending left at its end"), zoom: 2.6, car: 86, title: "And taken back",
          beats: [
            [0, "The next straight. Now Russell is the one in front."],
            [0.35, "So now it is Verstappen who has the advantage."],
            [0.67, "He goes past, 26 km/h faster, and leads again. It took him 17 seconds."],
          ] },
      ] },
    ] },

    { type: "chapter", id: "overtakes", nav: "Overtakes", blocks: [
      { type: "still", pic: filmed("safety-car", "A silver car with flashing orange lights leads the racing cars in a slow line", { silent: true, focus: "80% 50%" }), title: "One pause",
        text: "Lap 19. Two cars have crashed into each other. Everyone has to follow a safety car slowly, and nobody may overtake. When it leaves, all the cars are close together again." },
      { type: "passes", len: 6, turn: 52,
        marks: [{ at: [-770, 700], text: "The long straight", from: 33, box: [-9999, -660, -70, 9999] }, { at: [-560, -165], text: "The next straight", from: 33, box: [-9999, 60, -9999, -70] }],
        beats: [
          [0, "The whole race on one map. Every block is an overtake, standing where it happened."],
          [1, "One lap done, and there are 47 already, most of them in the first corners."],
          [3, "It goes on all through the field, not only at the front."],
          [10, "A block in colour is an overtake for first place. The colour is the team that took it."],
          [18.95, "The safety car. For six laps, nothing."],
          [25.05, "The race starts again."],
          [26, "19 in one lap."],
          [33, "About one in three happens on the long straight."],
          [42, "Verstappen loses first place 15 times on the long straight, and once on all the rest of the track."],
          [47, "Each time, he takes it back."],
          [49.9, "This map has the 283 that the timing data can place. Formula 1 counted 352."],
        ] },
    ] },

    { type: "chapter", id: "last-laps", nav: "Last laps", blocks: [
      { type: "road", scene: "laps", land: "city", show: "nearest", inside: true, len: 7, from: 38, to: 50, span: 3.4, bend: 0.75, here: 0.6,
        // Whoever is closest is on the other side from Verstappen, so that their name can be read
        lanes: { VER: -1, ANT: [[38, 1], [48, 1], [48.6, 0]], RUS: 0, NOR: [[38, -1], [48, -1], [48.6, 1]], PIA: -1, GAS: 1, HAM: 1, LEC: 0 },
        ask: { title: "Who wins now?", text: "Twelve laps left. Verstappen leads, and the cars behind him can all get past on the long straight. Will he be in front at the end?",
          yes: "Yes, he will", no: "No, someone else" },
        beats: [
          [38, "Now Kimi Antonelli is right behind him."],
          [38.6, "The long straight. Antonelli goes past."],
          [38.92, "The next straight. Verstappen takes it back."],
          [40.6, "Two laps later, the same again."],
          [40.94, "And Verstappen takes it back."],
          [42.6, "A third time."],
          [42.95, "He takes it back again."],
          [44.6, "A fourth time."],
          [44.94, "And again."],
          [46.6, "A fifth time."],
          [46.92, "It never lasts."],
          [47.25, "Russell hits the wall at a corner. He will finish ninth."],
          [48, "Antonelli can’t keep up any more. Norris takes second place."],
          [49, "The last lap. Norris gets closer, but not close enough."],
        ],
        verdict: { at: 49.9, yes: "You said he would be. You were right.", no: "You said someone else. He is still in front." } },
    ] },

    { type: "still", pic: filmed("finish", "A dark blue car crosses the finish line at night, an orange car behind it"), title: "He ends where he started",
      text: "After all of that, the car that started first finishes first. Verstappen wins by 0.6 seconds. Lando Norris is second, and Oscar Piastri, who started 17th, is third." },
    { type: "finish", cars: 5, text: "Scroll to bring them over the line. The gaps between the cars are the real ones." },
    { type: "result", title: "The final result", link: { href: "/2026-las-vegas/replay?driver=VER", label: "Watch any driver's race" } },
    { type: "notes", title: "What is measured, and what is not", notes: [
      { title: "Counted", text: "352 overtakes and the record of 186, from the rainy 2023 Dutch Grand Prix, are the numbers reported by Formula 1 and the press. I could not find a description of how Formula 1 counts. The map has fewer, 283: the places that changed in the live timing, stayed changed for two seconds, and could be found on the track. Places won while a car was changing tyres or behind the safety car are left out. The map counts first place changing hands 32 times, and Formula 1 35 times." },
      { title: "Measured", text: "Positions, gaps, speeds and car locations come from Formula 1 timing data, read with FastF1. Where two cars were level is worked out from their speeds and locations, and on lap 14 it agrees with the official times to within 0.2 seconds. For about half a minute of the first lap, Verstappen’s position was missing or late. There he is placed from his speed, from Russell’s speed at the same part of the track, and from the official gap between them." },
      { title: "Drawn", text: "On the road seen from above, the track is drawn straight and the cars larger than they are. In the last laps, cars far behind are drawn closer than they were; the seconds are the real ones. The data does not record which side of the track a car is on, so that part is drawn. On the map, overtakes within 36 metres of each other stand on the same pile." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race. The views of the two overtakes on lap 14 were laid out from the recorded track. The sound is real, but from another race: Formula 1 cars recorded at Fuji in 2007, shared freely on Freesound by Heigh-hoo. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
