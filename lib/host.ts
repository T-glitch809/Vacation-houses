import { adminClient } from "./supabase/server";
/** Ids of houses this member hosts. */
export async function hostedHouseIds(memberId: string): Promise<string[]> {
  const { data } = await adminClient().from("houses").select("id").eq("host_id", memberId);
  return (data ?? []).map((h) => h.id);
}
