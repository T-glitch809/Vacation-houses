"use client";
import { useActionState } from "react";
import { addMember, addHouse, type FormState } from "@/app/actions";
import type { Dict } from "@/lib/dict";

export function AddMemberForm({ t }: { t: Dict }) {
  const [state, action, saving] = useActionState<FormState, FormData>(addMember, null);
  return (
    <form action={action} className="row">
      <label className="field grow"><span>{t.email}</span><input type="email" name="email" required /></label>
      <label className="field grow"><span>{t.name}</span><input type="text" name="name" /></label>
      <button className="btn" disabled={saving}>{t.addMember}</button>
      {state?.error && <p className="note err" style={{ flexBasis: "100%" }}>{t.errGeneric}</p>}
    </form>
  );
}

export function AddHouseForm({ t }: { t: Dict }) {
  const [state, action, saving] = useActionState<FormState, FormData>(addHouse, null);
  return (
    <form action={action} className="row">
      <label className="field grow"><span>{t.name}</span><input type="text" name="name" required /></label>
      <label className="field grow"><span>{t.slug}</span><input type="text" name="slug" placeholder="hisa-3" /></label>
      <button className="btn" disabled={saving}>{t.addHouse}</button>
      {state?.error && <p className="note err" style={{ flexBasis: "100%" }}>{t.errGeneric}</p>}
    </form>
  );
}
