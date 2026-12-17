import type { Metadata } from "next";
import { ReportForm } from "@/components/visitor";
import { getSite, number } from "@/lib/site";
import { words } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: words[(await getSite()).language].report, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ title?: string }> }) {
  const title = number((await searchParams).title, Number.MAX_SAFE_INTEGER);
  return <ReportForm t={words[(await getSite()).language]} title={title} />;
}
