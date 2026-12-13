import { notFound } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { requireMember, visibleHouses } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { nightsLabel } from "@/lib/dict";
import { adminClient } from "@/lib/supabase/server";
import { currentSeason } from "@/lib/season";
import { photoFor, safeUrl } from "@/lib/photo";
import { googleLink } from "@/lib/calendar";
import { GALLERY } from "@/lib/photos";
import Image from "next/image";
import Scene from "@/components/Scene";
import Footer from "@/components/Footer";
import { today, fmt, nights } from "@/lib/dates";
import { cancelBooking } from "@/app/actions";
import type { Booking, Member } from "@/lib/types";
import Calendar, { type CalBooking } from "./Calendar";
import EditStay from "./EditStay";
import DecideForm from "./DecideForm";
import HostInfoForm from "./HostInfoForm";

export default async function HousePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await requireMember();
  const [t, lang] = await getDict();
  const houses = await visibleHouses(me);
  const house = houses.find((h) => h.slug === slug);
  if (!house) notFound();

  const db = adminClient();
  const now = today();
  const [{ data: rows }, { data: members }, { data: secret }] = await Promise.all([
    db.from("bookings").select("*").eq("house_id", house.id).gte("end_date", addMonths(now, -3)).order("start_date"),
    db.from("members").select("id,name,email,is_admin"),
    db.from("house_secrets").select("*").eq("house_id", house.id).maybeSingle(),
  ]);
  const bookings = (rows ?? []) as Booking[];
  const people = new Map(((members ?? []) as Member[]).map((m) => [m.id, m.name || m.email.split("@")[0]]));
  const nameOf = (id: string) => people.get(id) ?? "?";
  const isHost = house.host_id === me.id;
  const isAnyHost = houses.some((h) => h.host_id === me.id);

  const live = bookings.filter((b) => b.status === "pending" || b.status === "approved");
  const cal: CalBooking[] = live.map((b) => ({
    id: b.id, member: b.member_id, name: nameOf(b.member_id), start: b.start_date, end: b.end_date,
    status: b.status as "pending" | "approved", mode: b.mode, guests: b.guests,
  }));
  const mine = bookings.filter((b) => b.member_id === me.id && b.end_date >= now).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const showSecrets = isHost || bookings.some((b) => b.member_id === me.id && b.status === "approved" && b.end_date >= now);
  const requests = isHost ? live.filter((b) => b.status === "pending" || b.pending_change) : [];
  const host = house.host_id ? nameOf(house.host_id) : null;
  const season = currentSeason();
  const span = (a: string, b: string) => `${fmt(a, lang, { weekday: "short", day: "numeric", month: "short" })} – ${fmt(b, lang, { weekday: "short", day: "numeric", month: "short" })}`;

  return (
    <>
      <Header member={me} isHost={isAnyHost} />
      <section className="hero short">
        <Scene photo={photoFor(house.photo_url, season, house.scene)} alt={house.name} priority />
        <div className="wrap">
          <Link href="/houses" className="label" style={{ color: "rgba(255,255,255,.85)", textDecoration: "none" }}>← {t.backHouses}</Link>
          <h1 style={{ marginTop: 12 }}>{house.name}</h1>
          {host && <p className="lead">{t.host}: {host}{house.address ? ` · ${house.address}` : ""}</p>}
          {safeUrl(house.webcam_url) && (
            <a className="btn ghost-light" href={safeUrl(house.webcam_url)!} target="_blank" rel="noopener noreferrer" style={{ marginTop: 22 }}>
              <span className="live" aria-hidden="true" />{t.webcam} ↗
            </a>
          )}
        </div>
      </section>

      <div className="gallery wrap" aria-label="Galerija">
        {(GALLERY[house.scene] ?? []).map((p, i) => (
          <div key={i} className="g"><Image src={p} alt="" fill sizes="(max-width: 700px) 60vw, 25vw" placeholder="blur" /></div>
        ))}
      </div>

      <main className="wrap layout">
        <div>
          <Calendar
            t={t} lang={lang} today={now} houseId={house.id} me={me.id} isHost={isHost} bookings={cal}
          />
        </div>

        <aside>
          {isHost && (
            <section className="panel">
              <h3>{t.requests}</h3>
              {requests.length === 0 ? <p className="muted">{t.noRequests}</p> : (
                <div className="list">
                  {requests.map((b) => (
                    <div className="item" key={b.id}>
                      <strong>{nameOf(b.member_id)}</strong>
                      <span className="when">{span(b.start_date, b.end_date)}</span>
                      <span className="muted">{nightsLabel(t, nights(b.start_date, b.end_date))} · {b.guests} · {b.mode === "alone" ? t.alone : t.visitorsOk}</span>
                      {b.note && <span>“{b.note}”</span>}
                      {b.pending_change && (
                        <p className="note">
                          {b.pending_change.type === "cancel"
                            ? t.wantsCancel
                            : `${t.wantsEdit} ${span(b.pending_change.start_date!, b.pending_change.end_date!)}, ${b.pending_change.guests}`}
                        </p>
                      )}
                      <DecideForm id={b.id} t={t} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="panel">
            <h3>{t.myStays}</h3>
            {mine.length === 0 ? <p className="muted">{t.noStays}</p> : (
              <div className="list">
                {mine.map((b) => (
                  <div className="item" key={b.id}>
                    <span className={`badge ${b.status}`}>{t[b.status]}</span>
                    <span className="when">{span(b.start_date, b.end_date)}</span>
                    <span className="muted">{nightsLabel(t, nights(b.start_date, b.end_date))} · {b.guests} · {b.mode === "alone" ? t.alone : t.visitorsOk}</span>
                    {b.status === "declined" && b.decline_reason && (
                      <span className="muted">{b.decline_reason === "auto" ? t.autoDeclined : b.decline_reason}</span>
                    )}
                    {b.pending_change && <span className="badge pending">{t.changePending}</span>}
                    {b.status === "approved" && (
                      <div className="addcal">
                        <span>{t.approvedCal}</span>
                        <div className="row">
                          <a className="btn small" href={googleLink(b, house)} target="_blank" rel="noopener noreferrer">{t.googleCal}</a>
                          <a className="btn small line" href={`/api/ics/${b.id}`} download>{t.icsCal}</a>
                        </div>
                      </div>
                    )}
                    {(b.status === "pending" || b.status === "approved") && !b.pending_change && (
                      <div className="row" style={{ alignItems: "start" }}>
                        <EditStay t={t} b={{ id: b.id, start: b.start_date, end: b.end_date, guests: b.guests, mode: b.mode, note: b.note }} min={now} />
                        <details>
                          <summary>{t.cancel}</summary>
                          <form action={cancelBooking} className="row">
                            <input type="hidden" name="id" value={b.id} />
                            <span>{t.cancelAsk}</span>
                            <button className="btn small">{t.cancel}</button>
                          </form>
                        </details>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <h3>{t.info}</h3>
            <dl className="info">
              {house.address && (<div><dt>{t.address}</dt><dd>{house.address}</dd></div>)}
              {house.rules && (<div><dt>{t.rules}</dt><dd>{house.rules}</dd></div>)}
              {showSecrets && secret?.key_location && (<div><dt>{t.key}</dt><dd>{secret.key_location}</dd></div>)}
              {showSecrets && secret?.wifi_name && (
                <div><dt>{t.wifi}</dt><dd>{secret.wifi_name}{secret.wifi_password ? ` · ${t.password}: ${secret.wifi_password}` : ""}</dd></div>
              )}
            </dl>
            {!showSecrets && <p className="muted" style={{ marginTop: 14, fontSize: 15 }}>{t.secretsHidden}</p>}
            {isHost && (
              <details style={{ marginTop: 18 }}>
                <summary>{t.hostSettings}</summary>
                <HostInfoForm t={t} houseId={house.id} address={house.address} rules={house.rules}
                  keyLocation={secret?.key_location ?? ""} wifiName={secret?.wifi_name ?? ""} wifiPassword={secret?.wifi_password ?? ""} />
              </details>
            )}
          </section>
        </aside>
      </main>
      <Footer t={t} />
    </>
  );
}

function addMonths(s: string, n: number) {
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, d));
  return dt.toISOString().slice(0, 10);
}
