import type { Frame, Pic, Story } from "@/lib/story";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-hungary/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });
const opening = pic("open", "Two orange cars nose to tail out of an uphill corner, dry grass hills behind", { focus: "70% 50%" });

/** The aerial was generated from a diagram drawn in this frame (design/shots/make_hungary_refs.py), so the cars land on its track.
 *  Turn 130 fits the Hungaroring best into 16:9; the centre keeps it left of the text. The race runs clockwise. */
const circuit: Frame = { center: [-144, 150], width: 2200, turn: 130 };

export const story: Story = {
  replay: { frame: circuit, pic: pic("hungaroring", "The Hungaroring from above, among dry grass fields") },
  slug: "2026-hungary",
  title: "Race Story: Hungary 2026",
  description: "How Lando Norris won the 2026 Hungarian Grand Prix, told with the race's own timing data.",
  share: { src: at("share.jpg"), alt: "Two orange cars nose to tail out of a corner, with the words Norris wins Hungary" },
  hero: "NOR", rival: "PIA", also: ["VER"],
  card: {
    pic: opening,
    title: "Same car, one winner",
    text: "Lando Norris started first, but his teammate got in front. He had to find another way past.",
  },
  blocks: [
    { type: "still", pic: { ...opening, film: at("films/open") }, title: "Can he beat his teammate?",
      text: "Budapest, Hungary, 26 July 2026. Lando Norris starts first. Oscar Piastri starts third, in the same car." },
    { type: "cast", title: "Same team, same car", people: [
      { code: "NOR", text: "The driver this story follows. Look for his name in this colour." },
      { code: "PIA", text: "His teammate, and the one to beat." },
    ] },

    { type: "chapter", id: "start", nav: "Start", blocks: [
      { type: "road", scene: "start", land: "dry", show: "place", len: 3, from: 1, to: 2, span: 84,
        beats: [
          [0, "Norris has nobody in front of him. Piastri is two places behind."],
          [0.11, "Into the first corners, Piastri is right beside him."],
          [0.3, "Piastri gets past, and takes the lead."],
          [2, "Two laps done. Norris is second, one second behind."],
        ] },
    ] },

    { type: "chapter", id: "pit", nav: "Pit stop", blocks: [
      { type: "still", pic: filmed("pitstop", "A pit crew in orange around an orange car, seen from above", { silent: true }), title: "Both stop, nothing changes",
        text: "Every car has to change tyres at least once. Piastri stops on lap 16 and Norris on lap 17. Piastri is still one place ahead." },
    ] },

    { type: "chapter", id: "chase", nav: "Chase", blocks: [
      { type: "road", scene: "laps", land: "dry", show: "gap", len: 4.5, from: 24, to: 48, span: 13, bend: 0.5,
        lanes: { NOR: -1, PIA: 1, VER: 0, ANT: 1, HAM: 0, LEC: 1 },
        ask: { title: "Can he get past?", text: "By lap 24 Norris is 0.7 seconds behind Piastri. But the two cars are the same, and this track has few places to pass.",
          yes: "Yes, he can", no: "No, he’s stuck" },
        beats: [
          [24, "He is close enough to see every move Piastri makes."],
          [28, "Lap after lap, he can’t get past."],
          [33, "Piastri stops for new tyres. Norris stays out, and takes the lead."],
          [34, "It looks like a lot. But he has to stop too, and a stop costs about 20 seconds."],
          [38, "A slower car hits Piastri. He loses about three seconds."],
          [39, "Now Norris stops."],
          [40, "He comes out just in front of Piastri."],
          [42, "One more car to pass: Antonelli leads for now, on older tyres."],
          [46, "He passes Antonelli, and leads the race. Piastri is third."],
        ],
        verdict: { at: 47, yes: "You said he could. He did it with a later stop.", no: "You said he was stuck. A later stop got him past." } },
    ] },

    { type: "chapter", id: "slow-down", nav: "Slow down", blocks: [
      { type: "still", pic: filmed("stopped", "An orange car stopped on the grass beside the track, two marshals walking up to it", { silent: true, focus: "84% 50%" }), title: "Piastri is out",
        text: "Lap 56. Piastri was second, but he can’t go on. Every car has to slow down for a moment." },
      { type: "tyres", title: "A good moment to stop", before: 55, after: 57, drivers: ["NOR", "VER"],
        text: "When everyone is slow, a stop costs less time. This one costs about 11 seconds, not 20. Norris changes to soft tyres, which are the fastest but wear out first. He was 16.9 seconds ahead of Max Verstappen. After the stop he is still 5.5 seconds ahead." },
    ] },

    { type: "still", pic: filmed("finish", "An orange car alone on the main straight as the chequered flag waves and the team cheers on the wall"), title: "First again",
      text: "Norris wins by 15.1 seconds. Verstappen is second, and Kimi Antonelli is third." },
    { type: "result", title: "The final result", link: { href: "/2026-hungary/replay?driver=NOR", label: "Watch any driver's race" } },
    { type: "notes", title: "What is measured, and what is not", notes: [
      { title: "Measured", text: "Positions, gaps, lap times, tyres and car locations come from Formula 1 timing data, read with FastF1. Between lap ends, gaps change in a straight line. Carlos Sainz hit Piastri on lap 38 and got a five-second penalty. What it cost Piastri compares his laps 37 and 38 with the laps around them, so it is about three seconds, not an exact number. FastF1 did not record which tyre Sergio Pérez used from lap 22 to 46. Lewis Hamilton crossed the line fourth, but a five-second penalty for speeding in the pit lane put him fifth." },
      { title: "Drawn", text: "On the road seen from above, the track is drawn straight and the cars larger than they are. In the chase, cars far ahead or behind are drawn closer than they were; the seconds are the real ones. The data does not record which side of the track a car is on, so that part is drawn. In the replay, most car positions after lap 6 were missing or had the wrong time, so cars are placed from their lap times and the positions that fit them." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race, and the one of the stopped car does not show where it really stopped. The sound is real, but from another race: Formula 1 cars recorded at Fuji in 2007, shared freely on Freesound by Heigh-hoo. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
