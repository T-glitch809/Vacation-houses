import { cookies } from "next/headers";
import { DICT, type Dict, type Lang } from "./dict";
export type { Dict, Lang };

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get("lang")?.value;
  return c === "en" ? "en" : "sl";
}

export async function getDict(): Promise<[Dict, Lang]> {
  const lang = await getLang();
  return [DICT[lang], lang];
}

