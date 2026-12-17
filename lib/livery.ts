const files: Record<string, string> = {
  "Mercedes": "mercedes", "Red Bull Racing": "red-bull", "Ferrari": "ferrari", "McLaren": "mclaren",
  "Alpine": "alpine", "Racing Bulls": "racing-bulls", "Audi": "audi", "Williams": "williams",
  "Haas F1 Team": "haas", "Cadillac": "cadillac", "Aston Martin": "aston-martin",
};

/** Overhead picture of a team's car, nose to the right. Made by design/shots/make_cars.py. */
export const carImage = (team: string) => `/cars/${files[team]}.webp`;
