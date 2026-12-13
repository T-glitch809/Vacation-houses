import type { Booking, House } from "./types";

const compact = (d: string) => d.replaceAll("-", "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";

function details(b: Booking, house: House) {
  return [`${b.guests} oseb`, b.note, site() ? `${site()}/houses/${house.slug}` : ""].filter(Boolean).join("\n");
}

/** An all-day calendar event from arrival to departure day. */
export function icsFor(b: Booking, house: House) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nas drugi dom//SL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.id}@nasdrugidom`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(b.start_date)}`,
    `DTEND;VALUE=DATE:${compact(b.end_date)}`,
    `SUMMARY:${esc("Naš drugi dom · " + house.name)}`,
    house.address ? `LOCATION:${esc(house.address)}` : "",
    `DESCRIPTION:${esc(details(b, house))}`,
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean);
  return lines.join("\r\n") + "\r\n";
}

export function googleLink(b: Booking, house: House) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `Naš drugi dom · ${house.name}`,
    dates: `${compact(b.start_date)}/${compact(b.end_date)}`,
    details: details(b, house),
    location: house.address,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
