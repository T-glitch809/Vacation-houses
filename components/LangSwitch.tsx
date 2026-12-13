"use client";
import { useTransition } from "react";
import { setLang } from "@/app/actions";

export default function LangSwitch({ lang }: { lang: string }) {
  const [pending, start] = useTransition();
  return (
    <span className="lang" aria-busy={pending}>
      {(["sl", "en"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => start(() => setLang(l))}>
          {l.toUpperCase()}
        </button>
      ))}
    </span>
  );
}
