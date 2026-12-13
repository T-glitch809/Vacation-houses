"use client";
import { useActionState } from "react";
import { editBooking, type FormState } from "@/app/actions";
import type { Dict } from "@/lib/dict";

export default function EditStay({ t, b, min }: {
  t: Dict; min: string; b: { id: string; start: string; end: string; guests: number; mode: string; note: string };
}) {
  const [state, action, saving] = useActionState<FormState, FormData>(editBooking, null);
  return (
    <details style={{ flex: "1 1 100%" }}>
      <summary>{t.edit}</summary>
      <form action={action} className="stack">
        <input type="hidden" name="id" value={b.id} />
        <div className="row">
          <label className="field grow"><span>{t.arrive}</span><input type="date" name="start" defaultValue={b.start} min={min} required /></label>
          <label className="field grow"><span>{t.leave}</span><input type="date" name="end" defaultValue={b.end} min={min} required /></label>
          <label className="field" style={{ width: 100 }}><span>{t.guests}</span><input type="number" name="guests" min={1} max={30} defaultValue={b.guests} /></label>
        </div>
        <div className="radios">
          <label><input type="radio" name="mode" value="visitors_ok" defaultChecked={b.mode !== "alone"} />{t.visitorsOk}</label>
          <label><input type="radio" name="mode" value="alone" defaultChecked={b.mode === "alone"} />{t.alone}</label>
        </div>
        <label className="field"><span>{t.note}</span><input type="text" name="note" defaultValue={b.note} maxLength={300} /></label>
        {state?.error && <p className="note err">{String(t[state.error as keyof Dict])}</p>}
        {state?.ok && <p className="note">{String(t[state.ok as keyof Dict])}</p>}
        <button className="btn small" disabled={saving}>{t.save}</button>
      </form>
    </details>
  );
}
