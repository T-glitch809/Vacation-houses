export type Season = "winter" | "spring" | "summer" | "autumn";

export function seasonOf(month: number): Season {
  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "autumn";
}

export function currentSeason(): Season {
  const m = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Ljubljana", month: "numeric" }).format(new Date()));
  return seasonOf(m);
}

// Free Unsplash photos of Bohinj for now. Swap for your own: drop files in /public and use "/winter.jpg" etc.
const u = (id: string) => `https://unsplash.com/photos/${id}/download?w=2400`;
export const PHOTOS: Record<Season, string> = {
  winter: u("0iY1kLPNt_U"),
  spring: u("LYxlKXHbin4"),
  summer: u("uOelGVT-NUw"),
  autumn: u("BOjHQ9IdpXo"),
};
