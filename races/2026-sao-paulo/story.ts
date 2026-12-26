import type { Pic, Story } from "@/lib/story";

/** Everything that is only true of this race. Every number written into a sentence here was read from race.json. */

const at = (file: string) => `/races/2026-sao-paulo/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });

/** Still to be made: the photographs. Until then every picture is the diagram the aerial will be generated from
 *  (design/shots/make_sky_ref.py), and the story stays a draft. */
const diagram = pic("sky", "A diagram of the São Paulo circuit from above");

export const story: Story = {
  draft: true,
  slug: "2026-sao-paulo",
  title: "Race Story: São Paulo 2026",
  description: "How Max Verstappen went from 21st on the grid to second in the 2026 São Paulo Grand Prix, told with the race's own timing data.",
  hero: "VER", rival: "NOR", also: ["ANT", "HAD"],
  card: {
    title: "21st to 2nd",
    text: "Max Verstappen started behind almost everyone on a wet track. After eleven laps he was fifth. One car stayed out of reach.",
  },
  sky: { pic: diagram, frame: { center: [-146.8, -195.0], width: 1756.9, turn: 100 } },
  blocks: [
    { type: "sky", title: "21st to 2nd", car: { code: "VER", at: [-396, -406], text: "Verstappen, 21st" },
      text: "São Paulo, Brazil, November 2026. The track is wet. Max Verstappen starts 21st, and only one car starts behind him." },
    { type: "cast", people: [
      { code: "VER", number: "21", text: "Where he starts. The story follows him. Look for his name in this colour." },
      { code: "NOR", number: "1", text: "Lando Norris starts first. He is the car Verstappen never reaches." },
    ] },
    { type: "sky", show: "climb", place: true, len: 2.8, from: 0, to: 1, zoom: [1, 1.3], look: [-80, -330], title: "13th after one lap",
      text: "Each dot is where he goes past a car. One of them, Lance Stroll, he has to pass twice." },
    { type: "sky", show: "climb", place: true, len: 3.4, from: 1, to: 16.9, title: "{count} passes",
      beats: [
        [1, "Lap 2. Every car is on tyres made for a wet track."],
        [1.1, "Two more cars, both in the first corners of the lap."],
        [2.89, "Past Lewis Hamilton. Ninth."],
        [4.28, "Seventh, after five laps."],
        [7.26, "Sixth."],
        [10.24, "Lap 11: fifth, 16 seconds behind the leader."],
        [15.5, "The track is drying. The cars in front start to stop for dry-track tyres."],
      ] },
    { type: "sky", show: "climb", place: true, len: 3, from: 17, to: 44, title: "{secs} seconds behind first place",
      beats: [
        [17, "Lap 17: he stops for dry-track tyres, and comes back fourth."],
        [19.5, "Norris takes the lead on lap 20."],
        [23.16, "Past Kimi Antonelli, who led the first 19 laps. Third."],
        [30, "For 14 laps nothing changes. The car in front is Isack Hadjar, his teammate."],
        [37.05, "Lap 38: past Hadjar. Second. He started 21st."],
        [41, "Only Norris is in front now, about ten seconds away."],
      ] },
    { type: "sky", show: "climb", place: true, len: 2.4, from: 45, to: 54, title: "Lap 45: second to fifth",
      beats: [
        [45, "He stops for tyres a second time, before the others do, and comes back fifth, 36 seconds behind."],
        [48.5, "Norris stops on lap 49. Hadjar on lap 50."],
        [50.5, "Third, without passing anyone: the cars in front were in the pits."],
        [53, "Antonelli stops last, on lap 53."],
        [53.6, "Second again, and this time 7.5 seconds behind Norris."],
      ] },
    { type: "ask", pic: diagram, title: "Does he catch Norris?",
      text: "Lap 54 of 71. Verstappen is second, 7.5 seconds behind, on tyres four laps older than Norris’s. Seventeen laps are left.", yes: "Yes, he catches him", no: "No, Norris stays ahead" },
    { type: "sky", show: "gap", place: true, len: 3.4, from: 54, to: 71, title: "{gap} metres behind",
      beats: [
        [54, "Each time Norris crosses the line, this is how far away Verstappen is."],
        [56, "It does not shrink. Norris is pulling away."],
        [61, "Over a kilometre."],
        [62, "Lap 62: the first five all stop on the same lap, for wet-track tyres again."],
        [64, "On the wet track he is a little closer, then it grows again."],
        [70, "The last lap."],
      ] },
    { type: "still", pic: diagram, title: "Second, 14.6 seconds behind",
      text: "He passed 18 times on the track and finished in front of 19 cars. He was never closer to Norris than 7.5 seconds.",
      verdict: { yes: "You said he would catch him. He never got closer than 7.5 seconds.", no: "You said Norris would stay ahead. He did, by 14.6 seconds." } },
    { type: "result", cars: 5, title: "First by 14.6 seconds", text: "Norris won from first on the grid. Verstappen started 20 places behind him and finished one place behind him.", notes: [
      { title: "Measured", text: "Positions, gaps, tyres and car locations come from Formula 1 timing data, read with FastF1. A pass is counted where the live order shows two cars swap places and stay swapped, away from the pits. The metres between the two cars are worked out from where Verstappen was each time Norris crossed the line. Between those moments they change in a straight line." },
      { title: "Drawn", text: "The cars are larger than they are. The dots are where he passed, but on the maps of many laps his car drives only a lap or two, so it is not where he was at that moment. That the track was wet is read from the tyres: every car started on the kind made for a wet track, and the weather record of this race shows no rain." },
      { title: "Illustrated", text: "The pictures are generated, not recordings of the race. The view from above was generated from a diagram of the recorded track, so the road is where it really is, but what lies around it is not exact." },
    ] },
  ],
};
