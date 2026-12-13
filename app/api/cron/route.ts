import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { sendMail } from "@/lib/email";
import { addDays, fmt, today } from "@/lib/dates";

// Runs once a day (see vercel.json): auto-declines old requests and sends arrival reminders.
export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = adminClient();
  const cutoff = new Date(Date.now() - 5 * 864e5).toISOString();
  const [{ data: members }, { data: houses }] = await Promise.all([
    db.from("members").select("id,email,name"),
    db.from("houses").select("id,name,slug,address"),
  ]);
  const mail = (id: string) => members?.find((m) => m.id === id)?.email;
  const house = (id: string) => houses?.find((h) => h.id === id);

  // 1. New requests nobody answered in 5 days
  const { data: stale } = await db.from("bookings").select("*").eq("status", "pending").lt("created_at", cutoff);
  for (const b of stale ?? []) {
    await db.from("bookings").update({ status: "declined", decline_reason: "auto", updated_at: new Date().toISOString() }).eq("id", b.id);
    const h = house(b.house_id);
    await sendMail(mail(b.member_id), `Prošnja potekla: ${h?.name}`, [
      `Gostitelj v 5 dneh ni odgovoril na vašo prošnjo za ${fmt(b.start_date, "sl")} – ${fmt(b.end_date, "sl")}, zato je samodejno zavrnjena.`,
      "Lahko pošljete novo prošnjo.",
    ], `/houses/${h?.slug ?? ""}`);
  }

  // 2. Unanswered changes to approved stays: the original stay stays as it was
  const { data: changes } = await db.from("bookings").select("*").eq("status", "approved").not("pending_change", "is", null);
  for (const b of changes ?? []) {
    if (!b.pending_change?.requested_at || b.pending_change.requested_at >= cutoff) continue;
    await db.from("bookings").update({ pending_change: null }).eq("id", b.id);
    const h = house(b.house_id);
    await sendMail(mail(b.member_id), `Sprememba potekla: ${h?.name}`, [
      `Gostitelj v 5 dneh ni odgovoril na vašo spremembo, zato velja prvotno bivanje: ${fmt(b.start_date, "sl")} – ${fmt(b.end_date, "sl")}.`,
    ], `/houses/${h?.slug ?? ""}`);
  }

  // 3. Reminder two days before arrival
  const soon = addDays(today(), 2);
  const { data: arriving } = await db.from("bookings").select("*").eq("status", "approved").eq("reminder_sent", false).lte("start_date", soon).gte("start_date", today());
  for (const b of arriving ?? []) {
    const h = house(b.house_id);
    await sendMail(mail(b.member_id), `Kmalu v Bohinju: ${h?.name}`, [
      `Prihod: ${fmt(b.start_date, "sl", { weekday: "long", day: "numeric", month: "long" })}. Odhod: ${fmt(b.end_date, "sl", { weekday: "long", day: "numeric", month: "long" })}.`,
      h?.address ? `Naslov: ${h.address}` : "",
      "Lokacijo ključa, Wi-Fi in vremensko napoved najdete na strani hiše.",
    ].filter(Boolean), `/houses/${h?.slug ?? ""}`);
    await db.from("bookings").update({ reminder_sent: true }).eq("id", b.id);
  }

  return NextResponse.json({ declined: stale?.length ?? 0, expiredChanges: changes?.length ?? 0, reminders: arriving?.length ?? 0 });
}
