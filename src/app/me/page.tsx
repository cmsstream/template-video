import type { Metadata } from "next";
import { MyList } from "@/components/visitor";
import { getSite } from "@/lib/site";
import { wordsFor } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: wordsFor((await getSite()).language).account, robots: { index: false } };
}

export default async function Page() {
  const site = await getSite();
  return <MyList t={wordsFor(site.language)} brand={site.color} />;
}
