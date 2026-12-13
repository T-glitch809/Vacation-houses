import { NextResponse, type NextRequest } from "next/server";
import { getMember } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/server";
import { icsFor } from "@/lib/calendar";
import type { Booking, House } from "@/lib/types";

// Download one approved stay as an .ics file (Apple Calendar, Outlook, etc.)
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getMember();
  if (!me) return NextResponse.json({ error: "auth" }, { status: 401 });
  const { id } = await params;
  const db = adminClient();
  const { data: b } = await db.from("bookings").select("*").eq("id", id).maybeSingle();
  if (!b || b.member_id !== me.id || b.status !== "approved") return NextResponse.json({ error: "not found" }, { status: 404 });
  const { data: h } = await db.from("houses").select("*").eq("id", b.house_id).maybeSingle();
  if (!h) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(icsFor(b as Booking, h as House), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${(h as House).slug}-${b.start_date}.ics"`,
    },
  });
}
