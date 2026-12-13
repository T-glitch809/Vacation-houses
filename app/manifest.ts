import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bohinj",
    short_name: "Bohinj",
    start_url: "/houses",
    display: "standalone",
    background_color: "#f4f1ea",
    theme_color: "#1b2228",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
