"use client";
import { useActionState } from "react";
import { saveHouseInfo, type FormState } from "@/app/actions";
import type { Dict } from "@/lib/dict";

export default function HostInfoForm(p: {
  t: Dict; houseId: string; address: string; rules: string; keyLocation: string; wifiName: string; wifiPassword: string;
}) {
  const { t } = p;
  const [state, action, saving] = useActionState<FormState, FormData>(saveHouseInfo, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="house_id" value={p.houseId} />
      <label className="field"><span>{t.address}</span><input type="text" name="address" defaultValue={p.address} /></label>
      <label className="field"><span>{t.rules}</span><textarea name="rules" defaultValue={p.rules} /></label>
      <label className="field"><span>{t.key}</span><input type="text" name="key_location" defaultValue={p.keyLocation} /></label>
      <div className="row">
        <label className="field grow"><span>{t.wifi}</span><input type="text" name="wifi_name" defaultValue={p.wifiName} /></label>
        <label className="field grow"><span>{t.password}</span><input type="text" name="wifi_password" defaultValue={p.wifiPassword} /></label>
      </div>
      {state?.ok && <p className="note">{t.saved}</p>}
      {state?.error && <p className="note err">{t.errGeneric}</p>}
      <button className="btn small" disabled={saving}>{t.save}</button>
    </form>
  );
}
