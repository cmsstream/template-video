import Link from "next/link";
import { getSite } from "@/lib/site";
import { wordsFor } from "@/lib/text";

export default async function NotFound() {
  const t = wordsFor((await getSite()).language);
  return <div className="stack start"><h1>{t.lost}</h1><Link className="button" href="/">{t.goHome}</Link></div>;
}
