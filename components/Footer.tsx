import Link from "next/link";
import type { Dict } from "@/lib/dict";

export default function Footer({ t }: { t: Dict }) {
  return (
    <footer className="foot">
      <div className="wrap">
        <span>{t.brand}</span>
        <span>Bohinj · Trst</span>
        <Link href="/credits">{t.photoCredits}</Link>
      </div>
    </footer>
  );
}
