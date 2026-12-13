import { PHOTOS, type Season, type SceneKind } from "./season";
/** A house's own photo if set (https or a /public path), otherwise the area's photo for this season. */
export function photoFor(url: string | null | undefined, season: Season, scene: SceneKind = "alpine") {
  if (url && (/^https:\/\/[^\s"'()]+$/.test(url) || /^\/[\w\-./]+$/.test(url))) return url;
  return (PHOTOS[scene] ?? PHOTOS.alpine)[season];
}
export const safeUrl = (u: string | null | undefined) => (u && /^https:\/\/[^\s"']+$/.test(u) ? u : null);
