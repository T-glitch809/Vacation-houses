import Link from "next/link";
import { signOut } from "@/app/actions";
import { getDict } from "@/lib/i18n";
import type { Member } from "@/lib/types";
import LangSwitch from "./LangSwitch";

export default async function Header({ member, solid, isHost }: { member?: Member | null; solid?: boolean; isHost?: boolean }) {
  const [t, lang] = await getDict();
  return (
    <div className={solid ? "bar solid" : "bar"}>
      <div className="wrap">
        <Link href={member ? "/houses" : "/"} className="logo">
          Bohinj<small>{t.tagline.split(" ").slice(0, 2).join(" ")}</small>
        </Link>
        <nav className="nav">
          {member && <Link href="/houses">{t.houses}</Link>}
          {member && (member.is_admin || isHost) && <Link href="/stats">{t.stats}</Link>}
          {member?.is_admin && <Link href="/admin">{t.admin}</Link>}
          <LangSwitch lang={lang} />
          {member && (
            <form action={signOut}>
              <button type="submit">{t.logout}</button>
            </form>
          )}
        </nav>
      </div>
    </div>
  );
}
