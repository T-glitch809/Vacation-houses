import { createServerClient } from "@supabase/ssr";
import { createClient as createPlain } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { mockClient } from "./mock";

const MOCK = process.env.MOCK === "1";

/** Client that acts as the logged-in person (reads obey row level security). */
export async function userClient() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (MOCK) return mockClient as any as ReturnType<typeof createServerClient>;
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            /* called from a server component: the proxy refreshes cookies instead */
          }
        },
      },
    }
  );
}

/** Service-role client. Server only. Every caller must check permissions first. */
export function adminClient() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (MOCK) return mockClient as any as ReturnType<typeof createPlain>;
  return createPlain(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
