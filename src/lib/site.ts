import { headers } from "next/headers";

export type Ad = {
  id: number; kind: "place" | "page" | "link" | "video" | "push";
  place: "header" | "content" | "player" | "footer" | "page" | "episode_click" | "video_click" | "video_start";
  device: "all" | "phone" | "computer"; countries: string[]; per_day: number; gap: number; code: string; url: string;
  width: number; height: number; location: "head" | "body"; skip: number; file: { name: string; content: string } | null;
};
export type Verification = { kind: "meta" | "file"; name: string; content: string };
export type Site = {
  host: string; name: string; category: string; age_group: "all" | "18"; language: "en" | "fr" | "ar";
  description: string; logo_url: string; icon_url: string; color: string; dark: boolean; contact: string;
  legal: string; shows_ads: boolean; ads?: Ad[]; verify?: Verification[];
  search: { api: "anilist"; adult: boolean; hidden: number[] } | null;
};
export type Title = {
  id: number; name: string; category: string; cover: string | null; color: string | null; year: number | null;
  format: string | null; status: string | null; genres: string[] | null; score: number | null; popularity?: number | null; episodes: number | null;
  names?: Record<string, string> | null; description?: string | null; banner?: string | null;
};
export type Stream = { format: "hls" | "mp4" | "embed" | "link"; url: string; language: string; test: boolean };
export type TitleList = { titles: Title[]; more: boolean; page: number };

const NEW = 60_000;
const OLD = 24 * 60 * 60_000;
const memory = new Map<string, { time: number; site: Site | null }>();

const ask = (path: string, host: string, seconds?: number) => {
  const address = new URL(`/api/catalog/${path}`, process.env.CMS_URL);
  address.searchParams.set("site", host);
  return fetch(address, {
    headers: { Authorization: `Bearer ${process.env.CMS_KEY}` },
    signal: AbortSignal.timeout(15_000),
    ...(seconds ? { next: { revalidate: seconds } } : { cache: "no-store" as const }),
  });
};

export const hostOf = (list: Headers) =>
  (process.env.SITE_HOST || list.get("x-site-host") || list.get("host") || "").toLowerCase().split(":")[0];

/** The settings of one website. If the CMS stops, the last settings stay for one day. */
export async function loadSite(host: string): Promise<Site | null> {
  const saved = memory.get(host);
  if (saved && Date.now() - saved.time < NEW) return saved.site;
  try {
    const response = await ask("site", host);
    if (!response.ok && response.status !== 404) throw new Error(`CMS ${response.status}`);
    const site = response.ok ? ((await response.json()) as Site) : null;
    if (memory.size > 500) memory.clear();
    memory.set(host, { time: Date.now(), site });
    return site;
  } catch (error) {
    if (saved && Date.now() - saved.time < OLD) return saved.site;
    throw error;
  }
}

export async function getSite(): Promise<Site> {
  const site = await loadSite(hostOf(await headers()));
  if (!site) throw new Error("This website is not online."); // proxy.ts stops these visits before
  return site;
}

/** Data of the catalog, or null if it does not exist or the CMS cannot answer. */
export async function catalog<T>(site: Site, path: string): Promise<T | null> {
  try {
    const response = await ask(path, site.host, 300);
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

export const browse = (site: Site, page = 1) =>
  catalog<TitleList>(site, `browse?category=${site.category}&page=${page}`);

export const number = (text: string | undefined, maximum: number) => {
  const value = Number(text);
  return Number.isInteger(value) && value >= 1 && value <= maximum ? value : null;
};
