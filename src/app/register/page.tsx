import type { Metadata } from "next";
import { AccountForm } from "@/components/visitor";
import { getSite } from "@/lib/site";
import { words } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: words[(await getSite()).language].register, robots: { index: false } };
}

export default async function Page() {
  return <AccountForm t={words[(await getSite()).language]} kind="register" />;
}
