import type { Metadata } from "next";
import { BrowserSearch } from "@/components/browser-search";
import { Pages, Shelf } from "@/components/shelf";
import { catalog, getSite, number, type TitleList } from "@/lib/site";
import { wordsFor } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  return { title: wordsFor((await getSite()).language).search, robots: { index: false } };
}

type Props = { searchParams: Promise<{ q?: string | string[]; page?: string }> };

export default async function Search({ searchParams }: Props) {
  const site = await getSite();
  const t = wordsFor(site.language);
  const query = await searchParams;
  const q = String(query.q ?? "").trim().slice(0, 100);
  const page = number(query.page, 100) ?? 1;
  if (q.length < 2) return <h1>{t.searchFor}</h1>;
  const text = encodeURIComponent(q);
  if (site.search) {
    // The works of creators come from the CMS (no API call). The other titles come from AniList, in the browser.
    const own = page === 1 ? await catalog<TitleList>(site, `own?category=${site.category}&q=${text}`) : null;
    return (
      <>
        <h1>{t.results} <bdi>{q}</bdi></h1>
        {!!own?.titles.length && <Shelf titles={own.titles} brand={site.color} />}
        <BrowserSearch key={`${q}-${page}`} t={t} site={site} q={q} page={page} />
      </>
    );
  }
  const list = await catalog<TitleList>(site, `search?category=${site.category}&q=${text}&page=${page}`);
  return (
    <>
      <h1>{t.results} <bdi>{q}</bdi></h1>
      {!list && <p className="notice">{t.noCatalog}</p>}
      {list && !list.titles.length && <p className="soft">{t.nothing}</p>}
      {list && <Shelf titles={list.titles} brand={site.color} />}
      {list && <Pages page={page} more={list.more} path={`/search?q=${text}&`} next={t.next} previous={t.previous} />}
    </>
  );
}
