const pad = (n: number) => String(n).padStart(2, "0");
/** Today in Slovenia as YYYY-MM-DD. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Ljubljana" }).format(new Date());
}
export function parse(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function ymd(d: Date) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
export function addDays(s: string, n: number) {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}
export function nights(a: string, b: string) {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
}
export function fmt(s: string, lang: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return parse(s).toLocaleDateString(lang === "sl" ? "sl-SI" : "en-GB", { timeZone: "UTC", ...opts });
}
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
