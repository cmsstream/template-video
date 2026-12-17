import type { Metadata } from "next";
import { MyList } from "@/components/visitor";
import { getSite } from "@/lib/site";
import { words } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: words[(await getSite()).language].account, robots: { index: false } };
}

export default async function Page() {
  const site = await getSite();
  return <MyList t={words[site.language]} brand={site.color} />;
}
