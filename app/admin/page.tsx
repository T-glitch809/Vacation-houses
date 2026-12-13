import { redirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { requireMember } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { adminClient } from "@/lib/supabase/server";
import { updateMember, removeMember, updateHouse } from "@/app/actions";
import type { House, Member } from "@/lib/types";
import { AddMemberForm, AddHouseForm } from "./forms";

export default async function Admin() {
  const me = await requireMember();
  if (!me.is_admin) redirect("/houses");
  const [t] = await getDict();
  const db = adminClient();
  const [{ data: m }, { data: h }, { data: acc }] = await Promise.all([
    db.from("members").select("id,email,name,is_admin").order("name"),
    db.from("houses").select("*").order("sort").order("name"),
    db.from("house_access").select("member_id,house_id"),
  ]);
  const members = (m ?? []) as Member[];
  const houses = (h ?? []) as House[];
  const has = (mid: string, hid: string) => (acc ?? []).some((a) => a.member_id === mid && a.house_id === hid);

  return (
    <>
      <Header member={me} solid />
      <main className="wrap page">
        <h1>{t.admin}</h1>

        <section className="panel">
          <h2 style={{ marginBottom: 18 }}>{t.members}</h2>
          <AddMemberForm t={t} />
          <div style={{ marginTop: 24 }}>
            {members.map((x) => (
              <div key={x.id} className="member">
                <form action={updateMember} id={`m-${x.id}`} style={{ display: "contents" }}>
                  <input type="hidden" name="id" value={x.id} />
                  <div className="stack" style={{ gap: 4 }}>
                    <input type="text" name="name" defaultValue={x.name} placeholder={t.name} aria-label={t.name} />
                    <span className="muted" style={{ fontSize: 14 }}>{x.email}</span>
                  </div>
                  <div className="checks">
                    <label><input type="checkbox" name="is_admin" defaultChecked={x.is_admin} disabled={x.id === me.id} />{t.isAdmin}</label>
                  </div>
                  <div className="checks" aria-label={t.access}>
                    {houses.map((hh) => (
                      <label key={hh.id}>
                        <input type="checkbox" name="house" value={hh.id} defaultChecked={has(x.id, hh.id) || hh.host_id === x.id} />
                        {hh.name}
                      </label>
                    ))}
                  </div>
                </form>
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <button className="btn small" form={`m-${x.id}`}>{t.save}</button>
                  {x.id !== me.id && (
                    <form action={removeMember}>
                      <input type="hidden" name="id" value={x.id} />
                      <button className="btn small line">{t.remove}</button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2 style={{ marginBottom: 18 }}>{t.houses}</h2>
          <div className="list">
            {houses.map((x) => (
              <form key={x.id} action={updateHouse} className="item">
                <input type="hidden" name="id" value={x.id} />
                <div className="row">
                  <label className="field grow"><span>{t.name}</span><input type="text" name="name" defaultValue={x.name} required /></label>
                  <label className="field grow"><span>{t.host}</span>
                    <select name="host_id" defaultValue={x.host_id ?? ""}>
                      <option value="">{t.none}</option>
                      {members.map((mm) => <option key={mm.id} value={mm.id}>{mm.name || mm.email}</option>)}
                    </select>
                  </label>
                  <label className="field" style={{ width: 90 }}><span>{t.sort}</span><input type="number" name="sort" defaultValue={x.sort} /></label>
                </div>
                <label className="field"><span>{t.address}</span><input type="text" name="address" defaultValue={x.address} /></label>
                <div className="row">
                  <label className="field grow"><span>{t.photo}</span><input type="url" name="photo_url" defaultValue={x.photo_url} placeholder="https://…" /></label>
                  <label className="field grow"><span>{t.webcam}</span><input type="url" name="webcam_url" defaultValue={x.webcam_url} placeholder="https://…" /></label>
                </div>
                <div className="row">
                  <label className="field grow"><span>{t.sceneLabel}</span>
                    <select name="scene" defaultValue={x.scene}>
                      <option value="alpine">{t.sceneAlpine}</option>
                      <option value="coast">{t.sceneCoast}</option>
                    </select>
                  </label>
                  <label className="field" style={{ width: 140 }}><span>{t.lat}</span><input type="text" inputMode="decimal" name="lat" defaultValue={x.lat} /></label>
                  <label className="field" style={{ width: 140 }}><span>{t.lon}</span><input type="text" inputMode="decimal" name="lon" defaultValue={x.lon} /></label>
                </div>
                <div><button className="btn small">{t.save}</button> <span className="muted" style={{ marginLeft: 10, fontSize: 14 }}>/houses/{x.slug}</span></div>
              </form>
            ))}
          </div>
          <div style={{ marginTop: 24 }}><AddHouseForm t={t} /></div>
        </section>
      </main>
      <Footer t={t} />
    </>
  );
}
