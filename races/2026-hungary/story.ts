import type { Frame, Pic, Story } from "@/lib/story";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-hungary/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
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
    title: "First on the grid, second at the first corner",
    text: "Lando Norris started on pole, but his teammate led. He took the lead when they changed tyres.",
  },
  blocks: [
    { type: "still", pic: opening, title: "First on the grid, second at the first corner",
      text: "Lando Norris started the 2026 Hungarian Grand Prix on pole, but his teammate Oscar Piastri led. Scroll to see how Norris won." },
    { type: "steps", title: "The race in four steps" },

    { type: "chapter", id: "start", nav: "Start", step: "The start",
      summary: "Norris starts first. Piastri, in the other McLaren, starts third and leads after one lap.",
      blocks: [
        { type: "start", frame: circuit, pic: pic("hungaroring", "The Hungaroring from above, among dry grass fields"),
          headings: ["First", "Second", "Second"],
          texts: [
            "There are 22 cars, and Norris starts first. His teammate Oscar Piastri starts third, in the same car.",
            "Piastri passes him on the first lap.",
            "After two laps Piastri leads, one second ahead of Norris.",
          ] },
      ] },

    { type: "chapter", id: "first-stops", nav: "First stops", step: "The first stops",
      summary: "Both change tyres, one lap apart. Piastri stays in front.",
      blocks: [
        { type: "slider", title: "One lap apart", from: 15, to: 23, start: 15, span: 30,
          lanes: { NOR: -1, PIA: 1, VER: 0, ANT: -1, LEC: 1, HAM: 1 },
          texts: [
            "Each car has to change tyres at least once. Piastri stops on lap 16, Norris on lap 17. Kimi Antonelli has not stopped yet, so he leads for a few laps.",
            "Antonelli stops on lap 22, and the order is back where it was: Piastri first, Norris one second behind. Drag the slider to see it.",
          ] },
      ] },

    { type: "chapter", id: "second-stops", nav: "Second stops", step: "The second stops",
      summary: "Piastri stops on lap 33. Norris stays out six laps longer, and comes out in front.",
      blocks: [
        { type: "climb", from: 32, to: 46, span: 26,
          lanes: { NOR: -1, PIA: 1, VER: 0, ANT: -1, LEC: 1, HAM: 1, HAD: -1, RUS: 1 },
          beats: [
            [32, "Piastri leads Norris by 0.8 seconds. Both have one more stop to make."],
            [33, "Piastri stops first, on lap 33. Norris leads, and stays out."],
            [37, "Piastri comes up to lap Carlos Sainz. On lap 38 Sainz hits him at turn 2, and gets a five-second penalty. Piastri loses about three seconds."],
            [39, "Norris stops on lap 39."],
            [40, "He comes out 2.1 seconds ahead of Piastri. Verstappen and Antonelli have not stopped yet, so they lead for now."],
            [46, "Norris passes Antonelli, who is on older tyres, and leads. Piastri is third."],
          ] },
      ] },

    { type: "chapter", id: "slow-down", nav: "Slow down", step: "The free stop",
      summary: "Piastri drops out. While every car has to slow down, Norris changes tyres a third time and keeps the lead.",
      blocks: [
        { type: "tyres", title: "A cheap third stop", before: 55, after: 57, drivers: ["NOR", "VER", "LEC"],
          text: "On lap 56 Piastri drops out from second place. To clear the track, every car has to slow down for a lap. A stop costs less then, so Norris changes to soft tyres, which are fastest. His lead over Max Verstappen falls from 16.9 seconds to 5.5, and he stays first." },
      ] },

    { type: "still", pic: pic("finish", "An orange car alone on the main straight as the chequered flag waves and the team cheers on the wall"), title: "Norris wins",
      text: "He finishes 15.08 seconds ahead of Verstappen. Antonelli is third." },
    { type: "result", title: "The final result", link: { href: "/2026-hungary/replay?driver=NOR", label: "Watch any driver's race" } },
    { type: "statement", text: "Piastri led most of the race. Norris was in front after the second stops, by less than Piastri lost behind Sainz." },
    { type: "notes", title: "What is measured, and what is not", notes: [
      { title: "Measured", text: "Positions, gaps, lap times, tyres and car locations come from Formula 1 timing data, read with FastF1. Between lap ends, gaps are drawn as a straight line. FastF1 did not record which tyre Sergio Pérez used from lap 22 to 46. Lewis Hamilton crossed the line fourth, but a five-second penalty for speeding in the pit lane put him fifth." },
      { title: "Estimated", text: "What the collision cost Piastri compares his laps 37 and 38 with the laps around them, so it is about three seconds, not an exact number." },
      { title: "Illustrated", text: "The pictures are generated, not photographs of the race. The view from above was laid out from where Norris drove on one lap. In the replay, most car positions after lap 6 were missing or had the wrong time, so cars are placed from their lap times and the positions that fit them." },
    ] },
  ],
};
