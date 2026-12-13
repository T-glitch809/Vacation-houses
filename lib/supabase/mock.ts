/* In-memory stand-in for Supabase, used only when MOCK=1 (local design work, no database). */
import { today, addDays } from "../dates";

const t = today();
const d = (n: number) => addDays(t, n);
const M = { tina: "m1", marko: "m2", ana: "m3", luka: "m4", spela: "m5" };
const H = { h1: "h1", h2: "h2" };

const db: Record<string, Record<string, unknown>[]> = {
  members: [
    { id: M.tina, email: "tina@example.com", name: "Tina", is_admin: true },
    { id: M.marko, email: "marko@example.com", name: "Stric Marko", is_admin: false },
    { id: M.ana, email: "ana@example.com", name: "Teta Ana", is_admin: false },
    { id: M.luka, email: "luka@example.com", name: "Luka", is_admin: false },
    { id: M.spela, email: "spela@example.com", name: "Špela", is_admin: false },
  ],
  houses: [
    { id: H.h1, slug: "hisa-1", name: "Hiša 1", host_id: M.tina, address: "Ribčev Laz 82a, 4265 Bohinjsko Jezero, Slovenija", scene: "alpine", lat: 46.2786, lon: 13.8888, webcam_url: "https://www.whatsupcams.com/en/webcams/slovenia/upper-carniola/bohinj/lake-bohinj-ribcev-laz/", rules: "Čevlji ostanejo v predsobi.\nPeč ugasnite pred odhodom.\nSmeti odnesite v zabojnik pri cesti.", photo_url: "", sort: 1 },
    { id: H.h2, slug: "hisa-2", name: "Hiša 2", host_id: M.marko, address: "Aurisina Cave 24, 34011 Aurisina (TS), Italija", scene: "coast", lat: 45.755, lon: 13.667, webcam_url: "https://www.skylinewebcams.com/webcam/italia/friuli-venezia-giulia/trieste/portopiccolo.html", rules: "Drva so v lopi za hišo.", photo_url: "", sort: 2 },
  ],
  house_secrets: [
    { house_id: H.h1, key_location: "V omarici za elektriko, koda 4721", wifi_name: "Bohinj-Hisa1", wifi_password: "triglav2864" },
    { house_id: H.h2, key_location: "Pri sosedu Janezu", wifi_name: "Fuzina", wifi_password: "jezero" },
  ],
  house_access: [
    { member_id: M.ana, house_id: H.h1 }, { member_id: M.luka, house_id: H.h1 }, { member_id: M.luka, house_id: H.h2 }, { member_id: M.spela, house_id: H.h1 },
  ],
  bookings: [
    { id: "b1", house_id: H.h1, member_id: M.ana, start_date: d(3), end_date: d(8), guests: 4, mode: "visitors_ok", note: "Pridejo tudi otroci", join_of: null, status: "approved", decline_reason: "", pending_change: null, created_at: d(-10) },
    { id: "b2", house_id: H.h1, member_id: M.luka, start_date: d(6), end_date: d(9), guests: 2, mode: "alone", note: "Smučanje na Voglu", join_of: null, status: "pending", decline_reason: "", pending_change: null, created_at: d(-1) },
    { id: "b3", house_id: H.h1, member_id: M.tina, start_date: d(14), end_date: d(18), guests: 3, mode: "visitors_ok", note: "", join_of: null, status: "approved", decline_reason: "", pending_change: null, created_at: d(-3) },
    { id: "b4", house_id: H.h1, member_id: M.spela, start_date: d(20), end_date: d(24), guests: 2, mode: "visitors_ok", note: "", join_of: null, status: "approved", decline_reason: "", pending_change: { type: "edit", start_date: d(21), end_date: d(26), guests: 3, mode: "visitors_ok", note: "", requested_at: d(-1) }, created_at: d(-20) },
    { id: "b5", house_id: H.h2, member_id: M.marko, start_date: d(1), end_date: d(5), guests: 2, mode: "alone", note: "", join_of: null, status: "approved", decline_reason: "", pending_change: null, created_at: d(-5) },
    { id: "b6", house_id: H.h1, member_id: M.ana, start_date: d(-40), end_date: d(-33), guests: 4, mode: "visitors_ok", note: "", join_of: null, status: "approved", decline_reason: "", pending_change: null, created_at: d(-60) },
  ],
};

type Row = Record<string, unknown>;
type Res = { data: unknown; error: null };

class Q implements PromiseLike<Res> {
  private f: ((r: Row) => boolean)[] = [];
  private one: "single" | "maybe" | null = null;
  private sorts: [string, boolean][] = [];
  constructor(private table: string) {}
  select() { return this; }
  eq(k: string, v: unknown) { this.f.push((r) => r[k] === v); return this; }
  in(k: string, v: unknown[]) { this.f.push((r) => v.includes(r[k])); return this; }
  gte(k: string, v: string) { this.f.push((r) => String(r[k]) >= v); return this; }
  gt(k: string, v: string) { this.f.push((r) => String(r[k]) > v); return this; }
  lte(k: string, v: string) { this.f.push((r) => String(r[k]) <= v); return this; }
  lt(k: string, v: string) { this.f.push((r) => String(r[k]) < v); return this; }
  not(k: string) { this.f.push((r) => r[k] != null); return this; }
  order(k: string, o?: { ascending?: boolean }) { this.sorts.push([k, o?.ascending !== false]); return this; }
  maybeSingle() { this.one = "maybe"; return this; }
  single() { this.one = "single"; return this; }
  // writes are no-ops in mock mode
  insert() { return this; } update() { return this; } upsert() { return this; } delete() { return this; }
  then<A, B>(ok?: ((v: Res) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    let rows = (db[this.table] ?? []).filter((r) => this.f.every((fn) => fn(r)));
    for (const [k, asc] of [...this.sorts].reverse()) rows = [...rows].sort((a, b) => (String(a[k]) < String(b[k]) ? -1 : 1) * (asc ? 1 : -1));
    const data = this.one ? rows[0] ?? null : rows;
    return Promise.resolve({ data, error: null }).then(ok, bad);
  }
}

export const mockClient = {
  from: (table: string) => new Q(table),
  auth: {
    getUser: async () => ({ data: { user: process.env.MOCK_USER === "none" ? null : { email: process.env.MOCK_USER || "tina@example.com" } }, error: null }),
    signInWithOtp: async () => ({ error: null }),
    verifyOtp: async () => ({ error: null }),
    signOut: async () => ({ error: null }),
    exchangeCodeForSession: async () => ({ error: null }),
  },
};
