import Image, { type StaticImageData } from "next/image";

/** Full-bleed photo for heroes and house cards. Admin-set remote photos load as a plain background. */
export default function Scene({ photo, alt = "", priority = false, sizes = "100vw" }: { photo: StaticImageData | string; alt?: string; priority?: boolean; sizes?: string }) {
  if (typeof photo === "string") return <div className="scene photo" style={{ backgroundImage: `url("${photo}")` }} role="img" aria-label={alt} />;
  return <Image className="scene" src={photo} alt={alt} fill priority={priority} sizes={sizes} placeholder="blur" quality={80} />;
}
