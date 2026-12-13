import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getMember } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { CREDITS } from "@/lib/photos";

export default async function Credits() {
  const me = await getMember();
  const [t] = await getDict();
  return (
    <>
      <Header member={me} solid />
      <main className="wrap page">
        <div className="stack">
          <h1>{t.photoCredits}</h1>
          <p className="muted">{t.creditsLead}</p>
        </div>
        <div className="credits">
          {CREDITS.map((c) => (
            <figure key={c.source}>
              <div className="g"><Image src={c.photo} alt={c.title} fill sizes="320px" placeholder="blur" /></div>
              <figcaption>
                <strong>{c.title.replace(/\.(jpe?g|png)$/i, "")}</strong>
                <span>{c.artist} · {c.license}</span>
                <a href={c.source} target="_blank" rel="noopener noreferrer">Wikimedia Commons ↗</a>
              </figcaption>
            </figure>
          ))}
        </div>
      </main>
      <Footer t={t} />
    </>
  );
}
