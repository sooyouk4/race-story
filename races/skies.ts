/** The circuit from above for the replay of a race that has no story yet. Each picture was generated from a diagram of the recorded
 *  track (design/shots/make_sky_ref.py, room 1.3), so its frame puts the cars on the road; design/shots/check_sky.py draws the track over it.
 *  A story's own `replay` comes first (races/replays.ts). */
import type { Frame, Pic } from "@/lib/story";

export const skies: Record<string, { pic: Pic; frame: Frame }> = {
  "2026-austin": { pic: { src: "/races/2026-austin/shots/circuit.jpg", alt: "The circuit in Austin from above, in dry Texas scrubland with a tall tower in the middle" }, frame: { center: [661.0, 332.0], width: 2198.8, turn: 315 } },
  "2026-baku": { pic: { src: "/races/2026-baku/shots/circuit.jpg", alt: "The Baku street circuit from above, around the old walled town and along the sea front" }, frame: { center: [-665.1, -388.8], width: 2868.2, turn: 170 } },
  "2026-barcelona": { pic: { src: "/races/2026-barcelona/shots/circuit.jpg", alt: "The circuit near Barcelona from above, between dry hills, sheds and car parks" }, frame: { center: [-192.9, -180.0], width: 1676.9, turn: 105 } },
  "2026-kuala-lumpur": { pic: { src: "/races/2026-kuala-lumpur/shots/circuit.jpg", alt: "The Sepang circuit in Malaysia from above, surrounded by palm plantations" }, frame: { center: [62.2, -92.0], width: 2014.8, turn: 20 } },
  "2026-lusail": { pic: { src: "/races/2026-lusail/shots/circuit.jpg", alt: "The Lusail circuit in Qatar from above at dusk, lit in the desert" }, frame: { center: [193.8, 299.6], width: 2173.7, turn: 60 } },
  "2026-madrid": { pic: { src: "/races/2026-madrid/shots/circuit.jpg", alt: "The Madrid circuit from above, around large exhibition halls on the edge of the city" }, frame: { center: [139.0, 656.2], width: 2385.5, turn: 85 } },
  "2026-marina-bay": { pic: { src: "/races/2026-marina-bay/shots/circuit.jpg", alt: "The Singapore street circuit from above at night, lit streets between towers and dark water" }, frame: { center: [-613.2, -43.4], width: 1870.8, turn: 175 } },
  "2026-melbourne": { pic: { src: "/races/2026-melbourne/shots/circuit.jpg", alt: "The Melbourne circuit from above, running around a lake in a park" }, frame: { center: [-24.5, 242.2], width: 2494.6, turn: 70 } },
  "2026-mexico-city": { pic: { src: "/races/2026-mexico-city/shots/circuit.jpg", alt: "The Mexico City circuit from above, in a park inside the city" }, frame: { center: [563.5, -126.7], width: 1995.8, turn: 40 } },
  "2026-miami": { pic: { src: "/races/2026-miami/shots/circuit.jpg", alt: "The Miami circuit from above, running around a large stadium and its car parks" }, frame: { center: [312.5, -162.3], width: 1855.9, turn: 10 } },
  "2026-monte-carlo": { pic: { src: "/races/2026-monte-carlo/shots/circuit.jpg", alt: "Monaco from above, the track on streets around a harbour full of boats" }, frame: { center: [-357.0, -484.6], width: 1380.9, turn: 330 } },
  "2026-montreal": { pic: { src: "/races/2026-montreal/shots/circuit.jpg", alt: "The Montreal circuit from above, on a narrow island in a river" }, frame: { center: [147.4, 719.1], width: 2259.1, turn: 105 } },
  "2026-sao-paulo": { pic: { src: "/races/2026-sao-paulo/shots/circuit.jpg", alt: "The São Paulo circuit from above, a green bowl with houses pressing on every side" }, frame: { center: [-116.6, -339.7], width: 1473.5, turn: 100 } },
  "2026-shanghai": { pic: { src: "/races/2026-shanghai/shots/circuit.jpg", alt: "The Shanghai circuit from above, on flat land crossed by canals" }, frame: { center: [-148.9, -29.8], width: 2014.8, turn: 55 } },
  "2026-silverstone": { pic: { src: "/races/2026-silverstone/shots/circuit.jpg", alt: "Silverstone from above, an old airfield among green and yellow fields" }, frame: { center: [294.6, 456.6], width: 2266.0, turn: 95 } },
  "2026-spa": { pic: { src: "/races/2026-spa/shots/circuit.jpg", alt: "Spa-Francorchamps from above, running through forest in the hills" }, frame: { center: [256.6, -570.0], width: 2874.1, turn: 95 } },
  "2026-spielberg": { pic: { src: "/races/2026-spielberg/shots/circuit.jpg", alt: "The circuit at Spielberg in Austria from above, on green meadows beside dark forest" }, frame: { center: [-248.2, 212.7], width: 1721.6, turn: 40 } },
  "2026-suzuka": { pic: { src: "/races/2026-suzuka/shots/circuit.jpg", alt: "Suzuka from above, the track crossing over itself beside an amusement park" }, frame: { center: [-392.0, -194.0], width: 2568.8, turn: 0 } },
  "2026-zandvoort": { pic: { src: "/races/2026-zandvoort/shots/circuit.jpg", alt: "Zandvoort from above, in sand dunes beside the beach and the sea" }, frame: { center: [334.3, 305.1], width: 1807.9, turn: 165 } },
};
