"use client";
import { useState } from "react";
import { decide } from "@/app/actions";
import type { Dict } from "@/lib/dict";

export default function DecideForm({ id, t }: { id: string; t: Dict }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState(t.reasonFull);
  return (
    <form action={decide} className="stack" style={{ gap: 10 }}>
      <input type="hidden" name="id" value={id} />
      {declining && (
        <>
          <select name="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value={t.reasonFull}>{t.reasonFull}</option>
            <option value={t.reasonPlans}>{t.reasonPlans}</option>
            <option value="custom">{t.reasonCustom}</option>
          </select>
          {reason === "custom" && <input type="text" name="custom" placeholder={t.customPh} maxLength={300} required />}
        </>
      )}
      <div className="row">
        {!declining ? (
          <>
            <button className="btn small" name="verdict" value="approve">{t.approve}</button>
            <button type="button" className="btn small line" onClick={() => setDeclining(true)}>{t.decline}</button>
          </>
        ) : (
          <>
            <button className="btn small" name="verdict" value="decline">{t.decline}</button>
            <button type="button" className="btn small line" onClick={() => setDeclining(false)}>{t.keep}</button>
          </>
        )}
      </div>
    </form>
  );
}
