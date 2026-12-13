export type Season = "winter" | "spring" | "summer" | "autumn";
export type SceneKind = "alpine" | "coast";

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

// Free photos (Unsplash License). Swap for your own: drop files in /public and use "/winter.jpg" etc.
const u = (id: string) => `https://unsplash.com/photos/${id}/download?w=2400`;
export const PHOTOS: Record<SceneKind, Record<Season, string>> = {
  // Lake Bohinj
  alpine: {
    winter: u("0iY1kLPNt_U"), // World of Magic
    spring: u("LYxlKXHbin4"),
    summer: u("uOelGVT-NUw"),
    autumn: u("BOjHQ9IdpXo"), // Mihály Köles
  },
  // Duino coast, next to Aurisina (Jacob Morch)
  coast: {
    winter: u("TMNyU2MFTGw"),
    spring: u("TMNyU2MFTGw"),
    summer: u("TMNyU2MFTGw"),
    autumn: u("TMNyU2MFTGw"),
  },
};
