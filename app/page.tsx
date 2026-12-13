import { redirect } from "next/navigation";
import LangSwitch from "@/components/LangSwitch";
import Scene from "@/components/Scene";
import { getMember } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { currentSeason } from "@/lib/season";
import { SEASON_PHOTOS } from "@/lib/photos";
import LoginForm from "./LoginForm";

export default async function Home() {
  if (await getMember()) redirect("/houses");
  const [t, lang] = await getDict();
  const season = currentSeason();
  return (
    <main className="split">
      <section className="split-photo">
        <Scene photo={SEASON_PHOTOS.alpine[season]} alt="Bohinjsko jezero" priority sizes="(max-width: 900px) 100vw, 55vw" />
      </section>
      <section className="split-form">
        <div className="split-top">
          <span className="logo">{t.brand}</span>
          <LangSwitch lang={lang} />
        </div>
        <div className="split-body">
          <h1>{t.loginTitle}</h1>
          <p className="lead">{t.loginLead}</p>
          <LoginForm t={t} />
        </div>
        <a href="/credits" className="credit-link">{t.photoCredits}</a>
      </section>
    </main>
  );
}
