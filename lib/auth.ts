import { redirect } from "next/navigation";
import { userClient, adminClient } from "./supabase/server";
import type { House, Member } from "./types";

/** The logged-in, whitelisted member, or null. */
export async function getMember(): Promise<Member | null> {
  const sb = await userClient();
  const { data } = await sb.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: m } = await adminClient().from("members").select("id,email,name,is_admin").eq("email", email).maybeSingle();
  return (m as Member) ?? null;
}

export async function requireMember(): Promise<Member> {
  const m = await getMember();
  if (!m) redirect("/");
  return m;
}

/** Houses this member may see: admin sees all, hosts their own, others what the admin granted. */
export async function visibleHouses(m: Member): Promise<House[]> {
  const db = adminClient();
  const { data: houses } = await db.from("houses").select("*").order("sort").order("name");
  if (!houses) return [];
  if (m.is_admin) return houses as House[];
  const { data: acc } = await db.from("house_access").select("house_id").eq("member_id", m.id);
  const ids = new Set((acc ?? []).map((a) => a.house_id));
  return (houses as House[]).filter((h) => h.host_id === m.id || ids.has(h.id));
}

export async function canSeeHouse(m: Member, houseId: string) {
  return (await visibleHouses(m)).some((h) => h.id === houseId);
}
