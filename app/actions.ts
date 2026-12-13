"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { userClient, adminClient } from "@/lib/supabase/server";
import { getMember, canSeeHouse } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { icsFor, googleLink } from "@/lib/calendar";
import { today, isDate, nights, fmt } from "@/lib/dates";
import type { Booking, Change, House, Member, Mode } from "@/lib/types";

export type FormState = { ok?: string; error?: string; step?: "code"; email?: string } | null;

const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";

/* ---------- login ---------- */

export async function sendLink(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email", 200).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "notListed" };
  const { data } = await adminClient().from("members").select("id").eq("email", email).maybeSingle();
  if (!data) return { error: "notListed" };
  const h = await headers();
  const origin = site() || `https://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const sb = await userClient();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) {
    console.error(error);
    return { error: "errGeneric" };
  }
  return { step: "code", email };
}

export async function verifyCode(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email", 200).toLowerCase();
  const token = str(fd, "code", 10).replace(/\s/g, "");
  const sb = await userClient();
  const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, error: "badCode" };
  redirect("/houses");
}

export async function signOut() {
  const sb = await userClient();
  await sb.auth.signOut();
  redirect("/");
}

export async function setLang(lang: string) {
  (await cookies()).set("lang", lang === "en" ? "en" : "sl", { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

/* ---------- helpers ---------- */

async function loadHouse(id: string) {
  const { data } = await adminClient().from("houses").select("*").eq("id", id).maybeSingle();
  return data as House | null;
}
async function loadBooking(id: string) {
  const { data } = await adminClient().from("bookings").select("*").eq("id", id).maybeSingle();
  return data as Booking | null;
}
async function memberById(id: string | null) {
  if (!id) return null;
  const { data } = await adminClient().from("members").select("id,email,name,is_admin").eq("id", id).maybeSingle();
  return data as Member | null;
}
const who = (m: Member | null) => m?.name || m?.email || "Nekdo";
const span = (a: string, b: string) => `${fmt(a, "sl")} – ${fmt(b, "sl", { day: "numeric", month: "short", year: "numeric" })} (${nights(a, b)} noči)`;

function readStay(fd: FormData) {
  const start = str(fd, "start", 10);
  const end = str(fd, "end", 10);
  const guests = Math.min(30, Math.max(1, parseInt(str(fd, "guests", 3)) || 1));
  const mode: Mode = str(fd, "mode") === "alone" ? "alone" : "visitors_ok";
  const note = str(fd, "note", 300);
  if (!isDate(start) || !isDate(end) || end <= start || start < today() || nights(start, end) > 90) return null;
  return { start_date: start, end_date: end, guests, mode, note };
}

function refresh(house?: House | null) {
  revalidatePath("/houses");
  if (house) revalidatePath(`/houses/${house.slug}`);
}

/* ---------- bookings ---------- */

export async function createBooking(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getMember();
  if (!me) return { error: "errGeneric" };
  const house = await loadHouse(str(fd, "house_id", 40));
  if (!house || !(await canSeeHouse(me, house.id))) return { error: "errGeneric" };
  const stay = readStay(fd);
  if (!stay) return { error: "errDates" };
  const joinOf = str(fd, "join_of", 40) || null;
  const isHost = house.host_id === me.id;
  const { error } = await adminClient().from("bookings").insert({
    ...stay, house_id: house.id, member_id: me.id, join_of: joinOf,
    status: isHost ? "approved" : "pending",
  });
  if (error) {
    console.error(error);
    return { error: "errGeneric" };
  }
  if (!isHost) {
    const host = await memberById(house.host_id);
    await sendMail(host?.email, `Nova prošnja: ${house.name}, ${fmt(stay.start_date, "sl")}`, [
      `${who(me)} prosi za bivanje v hiši ${house.name}.`,
      span(stay.start_date, stay.end_date) + `, ${stay.guests} oseb, ${stay.mode === "alone" ? "želi mir" : "obiski dobrodošli"}.`,
      stay.note ? `Opomba: ${stay.note}` : "",
      "Potrdite ali zavrnite na strani hiše. Brez odgovora se prošnja samodejno zavrne po 5 dneh.",
    ].filter(Boolean), `/houses/${house.slug}`);
  }
  refresh(house);
  return { ok: isHost ? "booked" : "sent" };
}

export async function editBooking(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getMember();
  const b = await loadBooking(str(fd, "id", 40));
  if (!me || !b || b.member_id !== me.id) return { error: "errGeneric" };
  if (b.status !== "pending" && b.status !== "approved") return { error: "errGeneric" };
  const stay = readStay(fd);
  if (!stay) return { error: "errDates" };
  const house = await loadHouse(b.house_id);
  if (!house) return { error: "errGeneric" };
  const db = adminClient();
  const isHost = house.host_id === me.id;
  if (b.status === "pending" || isHost) {
    await db.from("bookings").update({ ...stay, pending_change: null, updated_at: new Date().toISOString() }).eq("id", b.id);
  } else {
    const change: Change = { type: "edit", ...stay, requested_at: new Date().toISOString() };
    await db.from("bookings").update({ pending_change: change, updated_at: new Date().toISOString() }).eq("id", b.id);
  }
  if (!isHost) {
    const host = await memberById(house.host_id);
    await sendMail(host?.email, `Sprememba: ${house.name}`, [
      `${who(me)} spreminja bivanje v hiši ${house.name}.`,
      `Prej: ${span(b.start_date, b.end_date)}`,
      `Novo: ${span(stay.start_date, stay.end_date)}, ${stay.guests} oseb.`,
      b.status === "approved" ? "Sprememba potrjenega bivanja potrebuje vašo potrditev." : "",
    ].filter(Boolean), `/houses/${house.slug}`);
  }
  refresh(house);
  return { ok: b.status === "approved" && !isHost ? "sent" : "saved" };
}

export async function cancelBooking(fd: FormData) {
  const me = await getMember();
  const b = await loadBooking(str(fd, "id", 40));
  if (!me || !b || b.member_id !== me.id) return;
  if (b.status !== "pending" && b.status !== "approved") return;
  const house = await loadHouse(b.house_id);
  if (!house) return;
  const db = adminClient();
  const isHost = house.host_id === me.id;
  if (b.status === "pending" || isHost) {
    await db.from("bookings").update({ status: "cancelled", pending_change: null, updated_at: new Date().toISOString() }).eq("id", b.id);
  } else {
    const change: Change = { type: "cancel", requested_at: new Date().toISOString() };
    await db.from("bookings").update({ pending_change: change, updated_at: new Date().toISOString() }).eq("id", b.id);
  }
  if (!isHost) {
    const host = await memberById(house.host_id);
    await sendMail(host?.email, `Preklic: ${house.name}`, [
      `${who(me)} preklicuje bivanje v hiši ${house.name}: ${span(b.start_date, b.end_date)}.`,
      b.status === "approved" ? "Preklic potrjenega bivanja potrebuje vašo potrditev." : "",
    ].filter(Boolean), `/houses/${house.slug}`);
  }
  refresh(house);
}

/** Host approves or declines a new request or a change to an approved stay. */
export async function decide(fd: FormData) {
  const me = await getMember();
  const b = await loadBooking(str(fd, "id", 40));
  if (!me || !b) return;
  const house = await loadHouse(b.house_id);
  if (!house || house.host_id !== me.id) return;
  const approve = str(fd, "verdict") === "approve";
  const preset = str(fd, "reason", 200);
  const reason = preset === "custom" ? str(fd, "custom", 300) : preset;
  const db = adminClient();
  const now = new Date().toISOString();
  const guest = await memberById(b.member_id);
  let subject = "", line = "";
  let approvedStay: Booking | null = null;

  if (b.status === "pending") {
    await db.from("bookings").update(approve ? { status: "approved", updated_at: now } : { status: "declined", decline_reason: reason, updated_at: now }).eq("id", b.id);
    subject = approve ? `Potrjeno: ${house.name}` : `Zavrnjeno: ${house.name}`;
    line = approve ? `Vaše bivanje je potrjeno: ${span(b.start_date, b.end_date)}.` : `Vaša prošnja za ${span(b.start_date, b.end_date)} je zavrnjena.`;
    if (approve) approvedStay = b;
  } else if (b.status === "approved" && b.pending_change) {
    const c = b.pending_change;
    if (approve && c.type === "cancel") {
      await db.from("bookings").update({ status: "cancelled", pending_change: null, updated_at: now }).eq("id", b.id);
      line = `Preklic je potrjen.`;
    } else if (approve && c.type === "edit") {
      await db.from("bookings").update({
        start_date: c.start_date, end_date: c.end_date, guests: c.guests, mode: c.mode, note: c.note ?? b.note,
        pending_change: null, reminder_sent: false, updated_at: now,
      }).eq("id", b.id);
      line = `Sprememba je potrjena: ${span(c.start_date!, c.end_date!)}.`;
      approvedStay = { ...b, start_date: c.start_date!, end_date: c.end_date!, guests: c.guests ?? b.guests, note: c.note ?? b.note };
    } else {
      await db.from("bookings").update({ pending_change: null, updated_at: now }).eq("id", b.id);
      line = `Sprememba ni potrjena. Velja prvotno bivanje: ${span(b.start_date, b.end_date)}.`;
    }
    subject = `${approve ? "Potrjeno" : "Zavrnjeno"}: sprememba, ${house.name}`;
  } else return;

  const calLines = approvedStay ? ["Dodajte ga v svoj koledar: priponka .ics (Apple, Outlook) ali Google koledar:", googleLink(approvedStay, house)] : [];
  const attachments = approvedStay
    ? [{ filename: `${house.slug}-${approvedStay.start_date}.ics`, content: icsFor(approvedStay, house), contentType: "text/calendar; charset=utf-8" }]
    : [];
  await sendMail(guest?.email, subject, [line, !approve && reason ? `Razlog: ${reason}` : "", ...calLines].filter(Boolean), `/houses/${house.slug}`, attachments);
  refresh(house);
}

/* ---------- house details (host) ---------- */

export async function saveHouseInfo(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getMember();
  const house = await loadHouse(str(fd, "house_id", 40));
  if (!me || !house || house.host_id !== me.id) return { error: "errGeneric" };
  const db = adminClient();
  await db.from("houses").update({ address: str(fd, "address", 300), rules: str(fd, "rules", 4000) }).eq("id", house.id);
  await db.from("house_secrets").upsert({
    house_id: house.id,
    key_location: str(fd, "key_location", 500),
    wifi_name: str(fd, "wifi_name", 100),
    wifi_password: str(fd, "wifi_password", 100),
  });
  refresh(house);
  return { ok: "saved" };
}

/* ---------- admin ---------- */

async function requireAdmin() {
  const me = await getMember();
  if (!me?.is_admin) throw new Error("Not allowed");
  return me;
}

export async function addMember(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const email = str(fd, "email", 200).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "errGeneric" };
  const { error } = await adminClient().from("members").upsert({ email, name: str(fd, "name", 80) }, { onConflict: "email" });
  revalidatePath("/admin");
  return error ? { error: "errGeneric" } : { ok: "saved" };
}

export async function updateMember(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "id", 40);
  const db = adminClient();
  const isAdmin = fd.get("is_admin") === "on" || id === admin.id; // you can't remove your own admin rights
  await db.from("members").update({ name: str(fd, "name", 80), is_admin: isAdmin }).eq("id", id);
  const { data: houses } = await db.from("houses").select("id");
  const chosen = new Set(fd.getAll("house").map(String));
  await db.from("house_access").delete().eq("member_id", id);
  const rows = (houses ?? []).filter((h) => chosen.has(h.id)).map((h) => ({ member_id: id, house_id: h.id }));
  if (rows.length) await db.from("house_access").insert(rows);
  revalidatePath("/admin");
}

export async function removeMember(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "id", 40);
  if (id === admin.id) return;
  await adminClient().from("members").delete().eq("id", id);
  revalidatePath("/admin");
}

export async function addHouse(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(fd, "name", 80);
  const slug = (str(fd, "slug", 40) || name).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!name || !slug) return { error: "errGeneric" };
  const db = adminClient();
  const { data, error } = await db.from("houses").insert({ name, slug, sort: 99 }).select("id").single();
  if (error || !data) return { error: "errGeneric" };
  await db.from("house_secrets").insert({ house_id: data.id });
  revalidatePath("/admin");
  revalidatePath("/houses");
  return { ok: "saved" };
}

export async function updateHouse(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  const host = str(fd, "host_id", 40) || null;
  await adminClient().from("houses").update({
    name: str(fd, "name", 80),
    host_id: host,
    sort: parseInt(str(fd, "sort", 4)) || 0,
    photo_url: str(fd, "photo_url", 500),
    webcam_url: /^https:\/\//.test(str(fd, "webcam_url", 500)) ? str(fd, "webcam_url", 500) : "",
    address: str(fd, "address", 300),
    scene: str(fd, "scene") === "coast" ? "coast" : "alpine",
    lat: Number(str(fd, "lat", 20)) || 46.2786,
    lon: Number(str(fd, "lon", 20)) || 13.8888,
  }).eq("id", id);
  revalidatePath("/admin");
  revalidatePath("/houses", "layout");
}
