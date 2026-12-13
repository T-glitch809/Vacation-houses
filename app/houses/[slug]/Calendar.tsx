"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createBooking, type FormState } from "@/app/actions";
import { nightsLabel, type Dict } from "@/lib/dict";
import Weather from "./Weather";

export type CalBooking = {
  id: string; member: string; name: string; start: string; end: string;
  status: "pending" | "approved"; mode: "visitors_ok" | "alone"; guests: number;
};

const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const nightsBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

export default function Calendar({ t, lang, today, houseId, me, isHost, bookings }: {
  t: Dict; lang: string; today: string; houseId: string; me: string; isHost: boolean; bookings: CalBooking[];
}) {
  const [ty, tm] = today.split("-").map(Number);
  const [view, setView] = useState({ y: ty, m: tm - 1 });
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [state, action, saving] = useActionState<FormState, FormData>(createBooking, null);
  const formRef = useRef<HTMLDivElement>(null);
  const locale = lang === "sl" ? "sl-SI" : "en-GB";

  useEffect(() => {
    if (state?.ok) { setStart(null); setEnd(null); }
  }, [state]);

  const days = useMemo(() => {
    const first = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    return { first, count };
  }, [view]);

  const on = (d: string) => bookings.filter((b) => b.start <= d && d < b.end);

  // Give each stay a fixed row ("lane") so a stay reads as one continuous bar across days
  const lanes = useMemo(() => {
    const sorted = [...bookings].sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end));
    const ends: string[] = [];
    const map = new Map<string, number>();
    for (const b of sorted) {
      let i = ends.findIndex((e) => e <= b.start);
      if (i < 0) { i = ends.length; ends.push(b.end); } else ends[i] = b.end;
      map.set(b.id, i);
    }
    return map;
  }, [bookings]);
  const nextDay = (d: string) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const overlapping = start && end ? bookings.filter((b) => b.start < end && start < b.end) : [];

  function pick(d: string) {
    if (d < today) return;
    if (!start || end) { setStart(d); setEnd(null); return; }
    if (d <= start) { setStart(d); return; }
    setEnd(d);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  }

  const move = (n: number) => setView(({ y, m }) => {
    const dt = new Date(Date.UTC(y, m + n, 1));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() };
  });
  const atStart = view.y === ty && view.m === tm - 1;
  const monthName = new Date(Date.UTC(view.y, view.m, 1)).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const dows = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }));
  const nice = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <>
      <div className="cal-head">
        <h2>{monthName}</h2>
        <button className="arrow" onClick={() => move(-1)} disabled={atStart} aria-label={t.prev}>‹</button>
        <button className="arrow" onClick={() => move(1)} aria-label={t.next}>›</button>
      </div>

      <div className="grid" role="grid">
        {dows.map((d) => <div className="dow" key={d}>{d}</div>)}
        {Array.from({ length: days.first }, (_, i) => <div className="day blank" key={"b" + i} />)}
        {Array.from({ length: days.count }, (_, i) => {
          const d = key(view.y, view.m, i + 1);
          const list = on(d);
          const past = d < today;
          const inSel = start && (end ? d >= start && d <= end : d === start);
          const edge = d === start || d === end;
          const cls = ["day", (days.first + i) % 7 >= 5 && "wk", past && "past", d === today && "today", inSel && (edge ? "edge" : "sel")].filter(Boolean).join(" ");
          return (
            <button key={d} className={cls} onClick={() => pick(d)} disabled={past} aria-pressed={!!inSel}
              aria-label={`${nice(d)}${list.length ? ", " + list.map((b) => b.name).join(", ") : ""}`}>
              <span className="n">{i + 1}</span>
              {Array.from({ length: Math.min(3, Math.max(0, ...list.map((b) => (lanes.get(b.id) ?? 0) + 1))) }, (_, lane) => {
                const b = list.find((x) => lanes.get(x.id) === lane);
                if (!b) return <span key={lane} className="chip gap" />;
                const col = (days.first + i) % 7;
                const first = b.start === d || col === 0;
                const last = nextDay(d) === b.end || col === 6;
                const cls = ["chip", b.status === "pending" && "pending", b.member === me && "mine", first && "s", last && "e", b.mode === "alone" && "alone"].filter(Boolean).join(" ");
                return (
                  <span key={lane} className={cls} title={`${b.name} · ${b.status === "pending" ? t.pending : t.approved} · ${b.mode === "alone" ? t.alone : t.visitorsOk}`}>
                    {first ? b.name : "\u00a0"}
                  </span>
                );
              })}
              {list.some((b) => (lanes.get(b.id) ?? 0) >= 3) && <span className="chip more">+{list.filter((b) => (lanes.get(b.id) ?? 0) >= 3).length}</span>}
            </button>
          );
        })}
      </div>
      <div className="legend">
        <span><i />{t.approved}</span>
        <span><i className="p" />{t.pending}</span>
        <span><i className="m" />{t.you}</span>
      </div>

      {state?.ok && <p className="note" style={{ marginTop: 20 }}>{String(t[state.ok as keyof Dict])}</p>}
      {!start && !state?.ok && <p className="hint">{t.pickDates}</p>}
      {start && !end && <p className="hint">{nice(start)} → {t.pickEnd}</p>}

      {start && end && (
        <div ref={formRef} className="card" style={{ marginTop: 32 }}>
          <form action={action} className="stack">
            <input type="hidden" name="house_id" value={houseId} />
            <h3 style={{ margin: 0 }}>{nice(start)} – {nice(end)}</h3>
            <p className="muted">{nightsLabel(t, nightsBetween(start, end))}</p>
            <div className="row">
              <label className="field grow"><span>{t.arrive}</span>
                <input type="date" name="start" value={start} min={today} required onChange={(e) => e.target.value && setStart(e.target.value)} />
              </label>
              <label className="field grow"><span>{t.leave}</span>
                <input type="date" name="end" value={end} min={start} required onChange={(e) => e.target.value && setEnd(e.target.value)} />
              </label>
              <label className="field" style={{ width: 110 }}><span>{t.guests}</span>
                <input type="number" name="guests" min={1} max={30} defaultValue={1} required />
              </label>
            </div>
            <div className="field">
              <span>{t.mode}</span>
              <div className="radios">
                <label><input type="radio" name="mode" value="visitors_ok" defaultChecked />{t.visitorsOk}</label>
                <label><input type="radio" name="mode" value="alone" />{t.alone}</label>
              </div>
            </div>
            {overlapping.length > 0 && (
              <div className="field">
                <span>{t.overlapNote}</span>
                <select name="join_of" defaultValue="">
                  <option value="">{t.joinNone}</option>
                  {overlapping.map((b) => (
                    <option key={b.id} value={b.id}>
                      {t.joinStay}: {b.name}, {nice(b.start)} – {nice(b.end)}{b.mode === "alone" ? ` (${t.alone})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <label className="field"><span>{t.note}</span>
              <input type="text" name="note" maxLength={300} placeholder={t.notePh} />
            </label>
            {state?.error && <p className="note err">{String(t[state.error as keyof Dict])}</p>}
            <div className="row">
              <button className="btn" disabled={saving}>{isHost ? t.book : t.request}</button>
              <button type="button" className="btn line" onClick={() => { setStart(null); setEnd(null); }}>{t.clear}</button>
            </div>
          </form>
          <div style={{ marginTop: 28 }}>
            <Weather t={t} lang={lang} start={start} end={end} houseId={houseId} />
          </div>
        </div>
      )}
    </>
  );
}
