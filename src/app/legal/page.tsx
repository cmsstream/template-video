import type { Metadata } from "next";
import { getSite } from "@/lib/site";
import { words } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: words[(await getSite()).language].legal, alternates: { canonical: "/legal" } };
}

export default async function Legal() {
  const site = await getSite();
  const t = words[site.language];
  return (
    <div className="stack">
      <h1>{t.legal}</h1>
      {site.legal && <p className="prose" dir="auto">{site.legal}</p>}
      <p>{t.contact}: <a href={`mailto:${site.contact}`}>{site.contact}</a></p>
    </div>
  );
}
