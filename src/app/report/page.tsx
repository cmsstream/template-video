import type { Metadata } from "next";
import { ReportForm } from "@/components/visitor";
import { getSite, number } from "@/lib/site";
import { wordsFor } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: wordsFor((await getSite()).language).report, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ title?: string }> }) {
  const title = number((await searchParams).title, Number.MAX_SAFE_INTEGER);
  return <ReportForm t={wordsFor((await getSite()).language)} title={title} />;
}
