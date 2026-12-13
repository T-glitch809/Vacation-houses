import Link from "next/link";
import Header from "@/components/Header";
import { requireMember, visibleHouses } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { adminClient } from "@/lib/supabase/server";
import { currentSeason } from "@/lib/season";
import { photoFor } from "@/lib/photo";

export default async function Houses() {
  const me = await requireMember();
  const [t] = await getDict();
  const houses = await visibleHouses(me);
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
              <Link key={h.id} href={`/houses/${h.slug}`} className="house" style={{ backgroundImage: `url(${photoFor(h.photo_url, season)})` }}>
                <div>
                  {hostName(h.host_id) && <span className="label" style={{ color: "rgba(255,255,255,.8)" }}>{t.host}: {hostName(h.host_id)}</span>}
                  <h2>{h.name}</h2>
                  {h.address && <span style={{ opacity: 0.85 }}>{h.address}</span>}
                  <span className="go">{t.open}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
