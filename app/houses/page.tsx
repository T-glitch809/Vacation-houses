import Link from "next/link";
import Header from "@/components/Header";
import { requireMember, visibleHouses } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { adminClient } from "@/lib/supabase/server";
import { currentSeason } from "@/lib/season";
import { photoFor } from "@/lib/photo";
import Scene from "@/components/Scene";
import Footer from "@/components/Footer";
import { today, fmt } from "@/lib/dates";

export default async function Houses() {
  const me = await requireMember();
  const [t, lang] = await getDict();
  const houses = await visibleHouses(me);
  const now = today();
  const { data: upcoming } = houses.length
    ? await adminClient().from("bookings").select("id,house_id,member_id,start_date,end_date,status")
        .in("house_id", houses.map((h) => h.id)).in("status", ["approved", "pending"]).gte("end_date", now).order("start_date")
    : { data: [] };
  const { data: everyone } = await adminClient().from("members").select("id,name,email");
  const nameOf = (id: string) => { const m = everyone?.find((x) => x.id === id); return m ? m.name || m.email.split("@")[0] : "?"; };
  const next = (hid: string) => (upcoming ?? []).filter((b) => b.house_id === hid).slice(0, 2);
  const occupied = (hid: string) => (upcoming ?? []).some((b) => b.house_id === hid && b.status === "approved" && b.start_date <= now && now < b.end_date);
  const hostIds = houses.map((h) => h.host_id).filter(Boolean) as string[];
  const { data: hosts } = hostIds.length
    ? await adminClient().from("members").select("id,name,email").in("id", hostIds)
    : { data: [] };
  const hostName = (id: string | null) => {
    const h = hosts?.find((x) => x.id === id);
    return h ? h.name || h.email : null;
  };
  const season = currentSeason();
  const isHost = houses.some((h) => h.host_id === me.id);

  return (
    <>
      <Header member={me} solid isHost={isHost} />
      <main className="wrap picker">
        <header>
          <p className="label">{me.name || me.email}</p>
          <h1>{t.chooseHouse}</h1>
          <p className="muted" style={{ fontSize: 19 }}>{t.chooseLead}</p>
        </header>
        {houses.length === 0 ? (
          <p className="note">{t.noHouses}</p>
        ) : (
          <div className="houses">
            {houses.map((h) => (
              <Link key={h.id} href={`/houses/${h.slug}`} className="house">
                <div className="media">
                <Scene photo={photoFor(h.photo_url, season, h.scene)} alt={h.name} sizes="(max-width: 900px) 100vw, 50vw" priority />
                <div className="cap">
                  {hostName(h.host_id) && <span className="label" style={{ color: "rgba(255,255,255,.8)" }}>{t.host}: {hostName(h.host_id)}</span>}
                  <h2>{h.name}</h2>
                  {h.address && <span style={{ opacity: 0.85 }}>{h.address}</span>}
                  <span className="go">{t.open}</span>
                </div>
                </div>
                <ul className="next">
                  <li className="label">{occupied(h.id) ? t.occupied : t.freeNow}</li>
                  {next(h.id).map((b) => (
                    <li key={b.id}>
                      <span>{nameOf(b.member_id)}{b.status === "pending" && <small>{t.pending.toLowerCase()}</small>}</span>
                      <span>{fmt(b.start_date, lang)} – {fmt(b.end_date, lang)}</span>
                    </li>
                  ))}
                  {next(h.id).length === 0 && <li className="muted">{t.nothingPlanned}</li>}
                </ul>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer t={t} />
    </>
  );
}
