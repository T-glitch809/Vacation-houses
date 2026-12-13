import { NextResponse, type NextRequest } from "next/server";
import { getMember, visibleHouses } from "@/lib/auth";
import { addDays, isDate, nights, today } from "@/lib/dates";

const DAILY = "temperature_2m_max,temperature_2m_min,precipitation_sum";
type Day = { date: string; max: number; min: number; rain: number; kind: "forecast" | "typical" };

async function getJson(url: string) {
  const r = await fetch(url, { next: { revalidate: 60 * 60 * 3 } });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export async function GET(req: NextRequest) {
  const me = await getMember();
  if (!me) return NextResponse.json({ error: "auth" }, { status: 401 });
  const house = (await visibleHouses(me)).find((h) => h.id === req.nextUrl.searchParams.get("house"));
  if (!house) return NextResponse.json({ error: "house" }, { status: 404 });
  const LAT = Number(house.lat) || 46.2786, LON = Number(house.lon) || 13.8888;
  const start = req.nextUrl.searchParams.get("start");
  const endParam = req.nextUrl.searchParams.get("end");
  if (!isDate(start) || !isDate(endParam) || endParam <= start) return NextResponse.json({ error: "dates" }, { status: 400 });

  // Show at most 14 days of the stay (arrival to departure day)
  const count = Math.min(nights(start, endParam) + 1, 14);
  const dates = Array.from({ length: count }, (_, i) => addDays(start, i));
  const lastForecast = addDays(today(), 15);
  const out = new Map<string, Day>();

  const inForecast = dates.filter((d) => d <= lastForecast);
  if (inForecast.length) {
    try {
      const f = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&daily=${DAILY}&timezone=Europe%2FLjubljana&forecast_days=16`);
      f.daily.time.forEach((d: string, i: number) => {
        if (inForecast.includes(d)) out.set(d, { date: d, max: f.daily.temperature_2m_max[i], min: f.daily.temperature_2m_min[i], rain: f.daily.precipitation_sum[i] ?? 0, kind: "forecast" });
      });
    } catch { /* fall back to typical below */ }
  }

  const missing = dates.filter((d) => !out.has(d));
  if (missing.length) {
    // Typical weather: average of the same calendar days over the last 10 years
    const thisYear = Number(today().slice(0, 4));
    const years = Array.from({ length: 10 }, (_, i) => thisYear - 1 - i);
    const shift = (d: string, y: number) => `${y}${d.slice(4)}`.replace(/-02-29$/, "-02-28");
    const sums = new Map<string, { max: number; min: number; rain: number; n: number }>();
    await Promise.all(years.map(async (y) => {
      const yOffset = Number(missing[0].slice(0, 4)) - y;
      const a = shift(missing[0], y);
      const b = shift(missing[missing.length - 1], Number(missing[missing.length - 1].slice(0, 4)) - yOffset);
      try {
        const h = await getJson(`https://archive-api.open-meteo.com/v1/archive?latitude=${LAT}&longitude=${LON}&daily=${DAILY}&timezone=Europe%2FLjubljana&start_date=${a}&end_date=${b}`);
        h.daily.time.forEach((d: string, i: number) => {
          const key = d.slice(5);
          const s = sums.get(key) ?? { max: 0, min: 0, rain: 0, n: 0 };
          if (h.daily.temperature_2m_max[i] == null) return;
          s.max += h.daily.temperature_2m_max[i]; s.min += h.daily.temperature_2m_min[i]; s.rain += h.daily.precipitation_sum[i] ?? 0; s.n++;
          sums.set(key, s);
        });
      } catch { /* skip that year */ }
    }));
    for (const d of missing) {
      const s = sums.get(d.slice(5)) ?? sums.get("02-28");
      if (s?.n) out.set(d, { date: d, max: s.max / s.n, min: s.min / s.n, rain: s.rain / s.n, kind: "typical" });
    }
  }

  const days = dates.map((d) => out.get(d)).filter(Boolean);
  if (!days.length) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  return NextResponse.json({ days });
}
