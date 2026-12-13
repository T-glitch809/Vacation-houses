import { PHOTOS, type Season } from "./season";
/** A house's own photo if set (https or a /public path), otherwise the season's photo. */
export function photoFor(url: string | null | undefined, season: Season) {
  if (url && (/^https:\/\/[^\s"'()]+$/.test(url) || /^\/[\w\-./]+$/.test(url))) return url;
  return PHOTOS[season];
}
