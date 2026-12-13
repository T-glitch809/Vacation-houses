import type { StaticImageData } from "next/image";
import { SEASON_PHOTOS } from "./photos";
import type { Season, SceneKind } from "./season";

/** A house's own photo if the admin set one (https or a /public path), otherwise the area's photo for this season. */
export function photoFor(url: string | null | undefined, season: Season, scene: SceneKind = "alpine"): StaticImageData | string {
  if (url && (/^https:\/\/[^\s"'()]+$/.test(url) || /^\/[\w\-./]+$/.test(url))) return url;
  return (SEASON_PHOTOS[scene] ?? SEASON_PHOTOS.alpine)[season];
}
export const safeUrl = (u: string | null | undefined) => (u && /^https:\/\/[^\s"']+$/.test(u) ? u : null);
