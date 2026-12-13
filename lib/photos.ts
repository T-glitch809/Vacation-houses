import type { StaticImageData } from "next/image";
import type { Season, SceneKind } from "./season";
import bohinj_summer from "@/assets/photos/bohinj-summer.jpg";
import bohinj_winter from "@/assets/photos/bohinj-winter.jpg";
import bohinj_spring from "@/assets/photos/bohinj-spring.jpg";
import bohinj_autumn from "@/assets/photos/bohinj-autumn.jpg";
import bohinj_church from "@/assets/photos/bohinj-church.jpg";
import bohinj_mist from "@/assets/photos/bohinj-mist.jpg";
import trst_coast from "@/assets/photos/trst-coast.jpg";
import trst_duino from "@/assets/photos/trst-duino.jpg";
import trst_rilke from "@/assets/photos/trst-rilke.jpg";
import trst_path from "@/assets/photos/trst-path.jpg";
import trst_pines from "@/assets/photos/trst-pines.jpg";

/* Real photos of the two places, stored in the site (assets/photos). All free-licensed from Wikimedia Commons;
   the credits below are shown on /credits as the licenses require. */

export const SEASON_PHOTOS: Record<SceneKind, Record<Season, StaticImageData>> = {
  alpine: { winter: bohinj_winter, spring: bohinj_spring, summer: bohinj_summer, autumn: bohinj_autumn },
  coast: { winter: trst_coast, spring: trst_rilke, summer: trst_coast, autumn: trst_duino },
};

/** Extra photos shown in each house's gallery strip. */
export const GALLERY: Record<SceneKind, StaticImageData[]> = {
  alpine: [bohinj_spring, bohinj_church, bohinj_mist, bohinj_autumn],
  coast: [trst_duino, trst_rilke, trst_path, trst_pines],
};

export const CREDITS: { photo: StaticImageData; title: string; artist: string; license: string; source: string }[] = [
  { photo: bohinj_summer, title: "Lake-bohinj-2554799.jpg", artist: "Iva Balk", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Lake-bohinj-2554799.jpg" },
  { photo: bohinj_winter, title: "Lake Bohinj on a crystal clear winter morning.jpg", artist: "Dreamy Pixel", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Lake_Bohinj_on_a_crystal_clear_winter_morning.jpg" },
  { photo: bohinj_spring, title: "Ribčev Laz, Bohinj - cerkev sv. Janeza Krstnika in kamniti ločni most.jpg", artist: "Abrget47j", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Rib%C4%8Dev_Laz,_Bohinj_-_cerkev_sv._Janeza_Krstnika_in_kamniti_lo%C4%8Dni_most.jpg" },
  { photo: bohinj_autumn, title: "Lake Bohinj Sunset (22862590695).jpg", artist: "strudelt from San Francisco, CA, USA", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Lake_Bohinj_Sunset_(22862590695).jpg" },
  { photo: bohinj_church, title: "Ribčev Laz (53370068692).jpg", artist: "Julien Maury", license: "Public domain", source: "https://commons.wikimedia.org/wiki/File:Rib%C4%8Dev_Laz_(53370068692).jpg" },
  { photo: bohinj_mist, title: "Lake Bohinj 2013 (4).jpg", artist: "Aleš Krivec", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Lake_Bohinj_2013_(4).jpg" },
  { photo: trst_coast, title: "34011 Duino-Aurisina TS, Italy - panoramio.jpg", artist: "simo93bs", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:34011_Duino-Aurisina_TS,_Italy_-_panoramio.jpg" },
  { photo: trst_duino, title: "Duino castle at sunset.jpg", artist: "Daniel Molina García", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Duino_castle_at_sunset.jpg" },
  { photo: trst_rilke, title: "Rilke 02.jpg", artist: "Tiesse", license: "Public domain", source: "https://commons.wikimedia.org/wiki/File:Rilke_02.jpg" },
  { photo: trst_path, title: "Rilke trail.JPG", artist: "Rasevic", license: "CC BY 3.0", source: "https://commons.wikimedia.org/wiki/File:Rilke_trail.JPG" },
  { photo: trst_pines, title: "Sentiero Rilke - Passeggiata autunnale 03.jpg", artist: "Wilrooij", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Sentiero_Rilke_-_Passeggiata_autunnale_03.jpg" },
];
