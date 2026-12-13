import Landscape from "./Landscape";
import type { Season } from "@/lib/season";

/** Drawn landscape with the photo layered on top. */
export default function Scene({ season, photo }: { season: Season; photo: string }) {
  return (
    <>
      <Landscape season={season} className="scene" />
      <div className="scene photo" style={{ backgroundImage: `url("${photo}")` }} />
    </>
  );
}
