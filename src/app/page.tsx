import type { Metadata } from "next";
import Link from "next/link";
import { AdPlace } from "@/components/ads";
import { Cover, Pages, Shelf } from "@/components/shelf";
import { label } from "@/lib/color";
import { browse, getSite, number } from "@/lib/site";
import { wordsFor } from "@/lib/text";

type Props = { searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = number((await searchParams).page, 100) ?? 1;
  return { alternates: { canonical: page > 1 ? `/?page=${page}` : "/" } };
}

export default async function Home({ searchParams }: Props) {
  const site = await getSite();
  const t = wordsFor(site.language);
  const page = number((await searchParams).page, 100) ?? 1;
  const list = await browse(site, page);
  if (!list?.titles.length) return <><h1>{site.name}</h1><p className="notice">{t.noCatalog}</p></>;
  const [first, ...others] = list.titles;
  return (
    <>
      {page === 1 && (
        <section className="first" style={label(first.color, site.color)}>
          <Cover title={first} first />
          <div className="words">
            <h1>{first.name}</h1>
            <p>{(first.genres ?? []).slice(0, 3).join(", ")}</p>
            <Link className="button" href={`/title/${first.id}`} prefetch={false}>{t.watch}</Link>
          </div>
        </section>
      )}
      <AdPlace t={t} ads={site.ads} place="content" />
      <h2>{t.popular}</h2>
      <Shelf titles={page === 1 ? others : list.titles} brand={site.color} />
      <Pages page={page} more={list.more} path="/?" next={t.next} previous={t.previous} />
    </>
  );
}
