import Landscape from "./Landscape";
import type { Season, SceneKind } from "@/lib/season";

/** Drawn landscape with the photo layered on top. */
export default function Scene({ season, photo, kind = "alpine" }: { season: Season; photo: string; kind?: SceneKind }) {
  return (
    <>
      <Landscape season={season} kind={kind} className="scene" />
      <div className="scene photo" style={{ backgroundImage: `url("${photo}")` }} />
    </>
  );
}
