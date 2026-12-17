/** Formula 1's own highlights of each race, on their YouTube channel. Linked to, never copied. By race date. */
const videos: Record<string, string> = {
  "2026-03-08": "lL_d84cN1UY", "2026-03-15": "t8HpVlineX4", "2026-03-29": "oAtYfF0_4-I", "2026-05-03": "5gYys4GL7S0",
  "2026-05-24": "QrRh2vOJQbw", "2026-06-07": "ipOT9ruRobc", "2026-06-14": "Ey8j_BlLvFM", "2026-06-28": "usP9O0zFVaA",
  "2026-07-05": "rnjmSOUYVp8", "2026-07-19": "I6RfOY_7leA", "2026-07-26": "_JeaXt_3Mhc", "2026-08-23": "3OMLs3yI-KE",
  "2026-09-06": "uptj3to1l7o", "2026-09-13": "NK7AfP_wi8M", "2026-09-26": "I9oahfzac0I", "2026-10-04": "U-V7IfBwN1I",
  "2026-10-11": "ohgEehLtucc", "2026-10-25": "srLm23RUAH0", "2026-11-01": "tIiRK7hKScU", "2026-11-08": "lkb5kqDJYXk",
  "2026-11-22": "Vyk_6bNm7lo", "2026-11-29": "G_FfByX4QBI", "2026-12-06": "gYVEQWkpIMA",
};
export const highlights = (date: string) => (videos[date] ? `https://www.youtube.com/watch?v=${videos[date]}` : undefined);
