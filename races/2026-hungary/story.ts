import type { Frame, Pic, Story } from "@/lib/story";

/** Everything that is only true of this race. Every number written into a sentence here was read from
 *  race.json and full/race_control.csv. */

const at = (file: string) => `/races/2026-hungary/${file}`;
const pic = (name: string, alt: string, more: Partial<Pic> = {}): Pic => ({ src: at(`shots/${name}.jpg`), alt, ...more });
const filmed = (name: string, alt: string, more: Partial<Pic> = {}) => pic(name, alt, { film: at(`films/${name}`), ...more });
const opening = pic("open", "Two orange cars, one close behind the other, seen over the heads of people on a grass bank", { focus: "60% 50%" });

/** The aerial was generated from a diagram drawn in this frame (design/shots/make_hungary_refs.py), so the cars land on its track.
 *  Turn 130 fits the Hungaroring best into 16:9; the centre keeps it left of the text. The race runs clockwise. */
const circuit: Frame = { center: [-144, 150], width: 2200, turn: 130 };

export const story: Story = {
  replay: { frame: circuit, pic: pic("hungaroring", "The Hungaroring from above, among dry grass fields") },
  slug: "2026-hungary",
  title: "Race Story: Hungary 2026",
  description: "How Oscar Piastri led the 2026 Hungarian Grand Prix and never finished it, told with the race's own timing data.",
  share: { src: at("share.jpg"), alt: "Two orange cars nose to tail out of a corner, with the words From first to out" },
  hero: "PIA", rival: "NOR", also: ["VER"],
  card: {
    pic: opening,
    title: "From first to out",
    text: "Oscar Piastri led the race, was hit by a car a lap behind, and never saw the finish.",
  },
  sky: { pic: pic("sky", "The Hungaroring from above, among dry grass hills and fields", { halves: true }), frame: { center: [90, 740], width: 2702.1, turn: 130 } },
  blocks: [
    { type: "sky", film: filmed("hero", "An orange racing car coming towards the camera in the heat, three cars close behind it", { silent: true, focus: "72% 50%" }), title: "From first to out", car: { code: "PIA", at: [-174, 228], text: "Piastri, first" },
      text: "Hungary, July 2026. Oscar Piastri takes the lead at this corner and leads 25 laps. Later a slower car hits him here, and then his car breaks down." },
    { type: "cast", people: [
      { code: "PIA", number: "3", text: "Where he starts. The story follows him. Look for his name in this colour." },
      { code: "NOR", number: "1", text: "Where his teammate starts, in the same car." },
    ] },
    { type: "sky", show: "start", len: 3, from: 0, to: 38, zoom: [2.6, 2.6], title: "Third to first in two corners",
      beats: [
        [0, "The start. Lando Norris has nobody in front of him. Piastri is two places behind."],
        [8, "Into the first corner, they are side by side."],
        [19, "Now the second corner."],
        [28, "Piastri gets past, and leads the race."],
      ] },
    { type: "sky", show: "climb", place: true, len: 3.2, from: 1, to: 37.9, title: "25 laps in front",
      beats: [
        [1, "He leads the first 15 laps. Norris stays about a second behind."],
        [15.8, "Lap 16: new tyres. Every car has to stop for them, so he will get the places back."],
        [22.5, "Lap 23: he leads again."],
        [32.6, "Lap 33: his second stop. He comes back fifth, 21 seconds behind."],
        [35.5, "Norris leads now. He has not made his second stop yet."],
      ] },
    { type: "still", pic: pic("hit", "A dark blue and white car runs into the back of an orange car in a corner, smoke and small pieces in the air", { focus: "76% 50%" }), key: true, title: "Lap 38: hit by a slower car",
      text: "The second corner again, where he took the lead. Carlos Sainz is a whole lap behind, and drives into him. Piastri loses about three seconds. Sainz gets a penalty." },
    { type: "ask", pic: filmed("pitstop", "A pit crew in orange around an orange car, seen from above", { silent: true }), title: "Can he still win?",
      text: "Lap 40 of 70. Norris has made his second stop too, and comes back 2.1 seconds in front of Piastri. The hit cost about three.", yes: "Yes, he can", no: "No, it’s over" },
    { type: "still", pic: filmed("stopped", "Through a wire fence: an orange car stopped on the grass beside the track, a marshal next to it", { silent: true, focus: "62% 50%" }), title: "Out on lap 56",
      text: "Norris pulls away. By lap 55 he is 12.8 seconds in front. Piastri is second when his car breaks down.",
      verdict: { yes: "You said he could still win. He was second when the car stopped.", no: "You said it was over. You were right." } },
    { type: "result", cars: 5, title: "Norris wins by 15.1 seconds", text: "Piastri is not among them. He stopped with 15 laps to go.", notes: [
      { title: "Measured", text: "Positions, gaps, tyres and car locations come from Formula 1 timing data, read with FastF1. Race control recorded the collision at turn 2, on Piastri’s lap 38, and gave Sainz a five-second penalty. What it cost Piastri compares his laps 37 and 38 with the laps around them, so it is about three seconds, not an exact number." },
      { title: "Reported", text: "That Piastri took the lead at the second corner, and that his car seems to have had a gearbox problem, is from the report of the FIA, which runs the sport." },
      { title: "Drawn", text: "On the first lap the cars are where they were recorded, but larger than they are. After lap 6 most car positions in this race are missing or have the wrong time, so where he was hit and where he stopped are not on the map. On the map of laps 2 to 38 his car drives only one lap: it is not where he was at that moment. In the replay, cars are placed from their lap times." },
      { title: "Illustrated", text: "The pictures and films are generated, not recordings of the race, so the collision and the stopped car did not look exactly like this. The view from above was generated from a diagram of the recorded track, so the road is where it really is, but the buildings, trees and water around it are not exact. The sound is real, but from another race: Formula 1 cars recorded at Fuji in 2007, shared freely on Freesound by Heigh-hoo. Those cars had louder, higher engines than today’s." },
    ] },
  ],
};
