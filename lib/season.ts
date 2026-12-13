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
