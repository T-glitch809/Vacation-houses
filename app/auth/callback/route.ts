import { NextResponse, type NextRequest } from "next/server";
import { userClient } from "@/lib/supabase/server";

// The magic link in the email lands here.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const sb = await userClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/houses", url.origin));
  }
  return NextResponse.redirect(new URL("/?link=expired", url.origin));
}
