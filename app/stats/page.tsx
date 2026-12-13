import { redirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { requireMember } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { adminClient } from "@/lib/supabase/server";
import { nights, today } from "@/lib/dates";
import type { Booking, House, Member } from "@/lib/types";

export default async function Stats({ searchParams }: { searchParams: Promise<{ y?: string }> }) {
  const me = await requireMember();
  const [t] = await getDict();
  const db = adminClient();
  const { data: allHouses } = await db.from("houses").select("*").order("sort");
  const houses = ((allHouses ?? []) as House[]).filter((h) => me.is_admin || h.host_id === me.id);
  if (!houses.length) redirect("/houses");

  const thisYear = Number(today().slice(0, 4));
  const y = Number((await searchParams).y) || thisYear;
  const [{ data: b }, { data: m }] = await Promise.all([
    db.from("bookings").select("*").eq("status", "approved").in("house_id", houses.map((h) => h.id))
      .lt("start_date", `${y + 1}-01-01`).gt("end_date", `${y}-01-01`),
    db.from("members").select("id,name,email"),
  ]);
  const people = new Map(((m ?? []) as Member[]).map((x) => [x.id, x.name || x.email]));

  // nights per person per house, clipped to the chosen year
  const table = new Map<string, Record<string, number>>();
  for (const x of (b ?? []) as Booking[]) {
    const s = x.start_date < `${y}-01-01` ? `${y}-01-01` : x.start_date;
    const e = x.end_date > `${y + 1}-01-01` ? `${y + 1}-01-01` : x.end_date;
    const row = table.get(x.member_id) ?? {};
    row[x.house_id] = (row[x.house_id] ?? 0) + nights(s, e);
    table.set(x.member_id, row);
  }
  const rows = [...table.entries()]
    .map(([id, r]) => ({ id, name: people.get(id) ?? "?", r, total: Object.values(r).reduce((a, c) => a + c, 0) }))
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...rows.map((r) => r.total));

  return (
    <>
      <Header member={me} solid isHost />
      <main className="wrap page">
        <div className="stack">
          <h1>{t.stats}</h1>
          <p className="muted">{t.statsLead}</p>
          <div className="row">
            {[thisYear - 2, thisYear - 1, thisYear, thisYear + 1].map((yy) => (
              <a key={yy} href={`/stats?y=${yy}`} className={yy === y ? "btn small" : "btn small line"}>{yy}</a>
            ))}
          </div>
        </div>
        <div className="panel scroll">
          <table className="table">
            <thead>
              <tr>
                <th>{t.person}</th>
                {houses.map((h) => <th key={h.id} className="num">{h.name}</th>)}
                <th className="num">{t.total}</th>
                <th style={{ width: "30%" }} aria-hidden />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={houses.length + 3} className="muted">—</td></tr>}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  {houses.map((h) => <td key={h.id} className="num">{r.r[h.id] ?? 0}</td>)}
                  <td className="num"><strong>{r.total}</strong></td>
                  <td><div style={{ height: 8, width: `${(r.total / max) * 100}%`, background: "var(--accent)" }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <Footer t={t} />
    </>
  );
}
