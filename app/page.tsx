import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { getMember } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { currentSeason, PHOTOS } from "@/lib/season";
import LoginForm from "./LoginForm";
import Scene from "@/components/Scene";
import Footer from "@/components/Footer";

export default async function Home() {
  if (await getMember()) redirect("/houses");
  const [t] = await getDict();
  const season = currentSeason();
  return (
    <>
      <Header />
      <main className="hero">
        <Scene season={season} photo={PHOTOS.alpine[season]} />
        <div className="wrap">
          <p className="label" style={{ color: "rgba(255,255,255,.8)" }}>{t.tagline}</p>
          <h1 style={{ marginTop: 14 }}>{t.loginTitle}</h1>
          <p className="lead">{t.loginLead}</p>
          <LoginForm t={t} />
        </div>
        <span className="credit">Photo: Unsplash</span>
      </main>
      <Footer />
    </>
  );
}
