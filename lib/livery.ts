/** Every team's car picture and colour. The colours are close to the ones the teams race in. */
const teams: Record<string, [file: string, colour: string]> = {
  "Mercedes": ["mercedes", "#00d7b6"], "Red Bull Racing": ["red-bull", "#1e41c8"], "Ferrari": ["ferrari", "#e3000f"], "McLaren": ["mclaren", "#ff8000"],
  "Alpine": ["alpine", "#ff87bc"], "Racing Bulls": ["racing-bulls", "#6692ff"], "Audi": ["audi", "#c9ced2"], "Williams": ["williams", "#1868db"],
  "Haas F1 Team": ["haas", "#dcdcdc"], "Cadillac": ["cadillac", "#d8b465"], "Aston Martin": ["aston-martin", "#00755e"],
};

/** Overhead picture of a team's car, nose to the right, with its shadow. Made by design/shots/make_cars.py. */
export const carImage = (team: string) => `/cars/${teams[team][0]}.webp`;

/** The same car large, cut out without a shadow: 1174 by 419. */
export const bigCar = (team: string) => `/cars/big/${teams[team][0]}.webp`;

/** A photograph of the team's car from behind, at the end of a pit lane: 2400 by 1350. Generated, with no faces and no marks. */
export const teamShot = (team: string) => `/teams/${teams[team][0]}.jpg`;

const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

/** Black or white on a team's colour, whichever reads better. */
export const onTeam = (team: string) => { const l = light(teams[team][1]); return (l + 0.05) / 0.056 > 1.05 / (l + 0.05) ? "black" : "white"; };

/** A colour so close to white that a line in it needs a dark edge on a light page. */
export const isPale = (team: string) => light(teams[team][1]) > 0.55;

/** The dark team colours, lifted so that a thin line in them can be seen on a photograph. */
const lifted: Record<string, string> = { "Red Bull Racing": "#3f63ff", "Aston Martin": "#1fb36b", "Williams": "#39a0ff", "Ferrari": "#ff2a1f", "Racing Bulls": "#9db8ff" };
export const lineColour = (team: string) => lifted[team] ?? teams[team][1];

/** Turns a part of the page into a team's colour. For `className="team"`. */
export const teamStyle = (team: string) => ({ "--team": teams[team][1], "--on": onTeam(team) === "black" ? "#111111" : "#ffffff" }) as React.CSSProperties;
