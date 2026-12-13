"use client";
import { useEffect, useState } from "react";
import type { Dict } from "@/lib/dict";

type Day = { date: string; max: number; min: number; rain: number; kind: "forecast" | "typical" };

export default function Weather({ t, lang, start, end, houseId }: { t: Dict; lang: string; start: string; end: string; houseId: string }) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setDays(null); setFailed(false);
    fetch(`/api/weather?house=${houseId}&start=${start}&end=${end}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => live && setDays(d.days))
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [start, end, houseId]);

  const locale = lang === "sl" ? "sl-SI" : "en-GB";
  const typical = days?.some((d) => d.kind === "typical");
  return (
    <div className="stack">
      <h3 style={{ margin: 0 }}>{t.weather}{days && <span className="label" style={{ marginLeft: 12 }}>{typical ? t.typical : t.forecast}</span>}</h3>
      {failed && <p className="muted">{t.errGeneric}</p>}
      {!days && !failed && <p className="muted">…</p>}
      {days && (
        <div className="wx">
          {days.map((d) => (
            <div key={d.date} title={d.kind === "typical" ? t.typical : t.forecast} style={d.kind === "typical" ? { borderStyle: "dashed" } : undefined}>
              <span className="muted">{new Date(d.date + "T00:00:00Z").toLocaleDateString(locale, { weekday: "short", day: "numeric", timeZone: "UTC" })}</span>
              <b>{Math.round(d.max)}°</b>
              <span className="muted">{Math.round(d.min)}° · {d.rain.toFixed(d.rain < 10 ? 1 : 0)} mm</span>
            </div>
          ))}
        </div>
      )}
      {typical && <p className="muted" style={{ fontSize: 14 }}>{t.typicalNote}</p>}
    </div>
  );
}
