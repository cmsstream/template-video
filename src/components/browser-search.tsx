"use client";
import { useEffect, useState } from "react";
import type { Site, Title } from "@/lib/site";
import type { Words } from "@/lib/text";
import { Shelf } from "./shelf";

// The browser of the visitor asks AniList. Thus, the AniList limit counts for each visitor.
const QUERY = `query($page: Int, $type: MediaType, $adult: Boolean, $search: String) {
  Page(page: $page, perPage: 24) { pageInfo { hasNextPage }
    media(type: $type, isAdult: $adult, search: $search, sort: [SEARCH_MATCH], format_not: NOVEL) {
      id title { romaji english native } coverImage { large color } startDate { year } tags { name } } } }`;
const PROHIBITED = new Set(["loli", "shota"]); // the same rule as in the CMS

type Media = {
  id: number; title: Record<string, string | null>; coverImage: { large: string; color: string | null };
  startDate: { year: number | null }; tags: { name: string }[];
};

export function BrowserSearch({ t, site, q, page }: { t: Words; site: Site; q: string; page: number }) {
  const [result, setResult] = useState<{ titles: Title[]; more: boolean } | "error" | null>(null);
  useEffect(() => {
    const search = site.search!;
    const hidden = new Set(search.hidden);
    const stop = new AbortController();
    fetch("https://graphql.anilist.co", {
      method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: QUERY,
        variables: { page, search: q, adult: search.adult, type: site.category.startsWith("anime") ? "ANIME" : "MANGA" },
      }),
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then(({ data }) => {
        const media: Media[] = data.Page.media;
        const titles = media
          .filter((m) => !hidden.has(m.id) && !(search.adult && m.tags.some((tag) => PROHIBITED.has(tag.name.toLowerCase()))))
          .map((m) => ({
            id: m.id, name: m.title.english || m.title.romaji || m.title.native || "-", category: site.category,
            cover: m.coverImage.large, color: m.coverImage.color, year: m.startDate.year,
            format: null, status: null, genres: null, score: null, episodes: null,
          }));
        setResult({ titles, more: data.Page.pageInfo.hasNextPage });
      })
      .catch((error) => { if (error?.name !== "AbortError") setResult("error"); });
    return () => stop.abort();
  }, [site, q, page]);

  if (result === null) return <p className="soft" aria-busy="true">{t.find}…</p>;
  if (result === "error") return <p className="notice">{t.noCatalog}</p>;
  if (!result.titles.length) return <p className="soft">{t.nothing}</p>;
  return (
    <>
      <Shelf titles={result.titles} brand={site.color} link={(id) => `/title/anilist/${id}`} />
      <nav className="pages">
        {page > 1 && <a className="button quiet" href={`/search?q=${encodeURIComponent(q)}&page=${page - 1}`}>{t.previous}</a>}
        {result.more && page < 100 && <a className="button quiet" href={`/search?q=${encodeURIComponent(q)}&page=${page + 1}`}>{t.next}</a>}
      </nav>
    </>
  );
}
