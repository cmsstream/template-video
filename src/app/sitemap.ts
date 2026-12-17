import type { MetadataRoute } from "next";
import { browse, getSite } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSite();
  const lists = [await browse(site, 1), await browse(site, 2)];
  const ids = new Set(lists.flatMap((list) => list?.titles.map((title) => title.id) ?? []));
  return [{ url: `https://${site.host}/` }, ...[...ids].map((id) => ({ url: `https://${site.host}/title/${id}` }))];
}
