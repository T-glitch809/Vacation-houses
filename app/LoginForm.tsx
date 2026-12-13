"use client";
import { useActionState, useState } from "react";
import { sendLink, verifyCode, type FormState } from "./actions";
import type { Dict } from "@/lib/dict";

export default function LoginForm({ t }: { t: Dict }) {
  const [k, setK] = useState(0);
  return <Inner key={k} t={t} onReset={() => setK((x) => x + 1)} />;
}

function Inner({ t, onReset }: { t: Dict; onReset: () => void }) {
  const [sent, sendAction, sending] = useActionState<FormState, FormData>(sendLink, null);
  const [checked, verifyAction, verifying] = useActionState<FormState, FormData>(verifyCode, null);
  const state = checked ?? sent;
  const onCode = state?.step === "code";
  const err = state?.error as keyof Dict | undefined;

  if (onCode) {
    return (
      <form action={verifyAction} className="login">
        <p style={{ fontSize: 20, fontFamily: "var(--serif)" }}>{t.checkMail}</p>
        <p style={{ opacity: 0.9 }}>{t.checkMailLead}</p>
        <input type="hidden" name="email" value={state.email} />
        <label className="field">
          <span style={{ color: "rgba(255,255,255,.85)" }}>{t.code} · {state.email}</span>
          <input type="text" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} required autoFocus />
        </label>
        {err && <p className="note err">{String(t[err])}</p>}
        <button className="btn light" disabled={verifying}>{t.verify}</button>
        <button type="button" className="linkish" onClick={onReset}>{t.otherEmail}</button>
      </form>
    );
  }
  return (
    <form action={sendAction} className="login">
      <label className="field">
        <span style={{ color: "rgba(255,255,255,.85)" }}>{t.email}</span>
        <input type="email" name="email" autoComplete="email" required />
      </label>
      {sent?.error && <p className="note err">{String(t[sent.error as keyof Dict])}</p>}
      <button className="btn light" disabled={sending}>{t.sendLink}</button>
    </form>
  );
}
