"use client";
import { useEffect, useState } from "react";
import type { Ad } from "@/lib/site";
import type { Words } from "@/lib/text";

let country: Promise<string> | undefined;
const getCountry = () => (country ??= fetch("/api/country").then((r) => r.json()).then((data) => data.country).catch(() => ""));

/** The ads that this visitor can see: device and country. The pages are the same for all, so the browser decides. */
export function useAds(ads: Ad[] | undefined, places: string[]) {
  const [shown, setShown] = useState<Ad[]>([]);
  const key = places.join();
  useEffect(() => {
    let gone = false;
    const device = matchMedia("(max-width: 48rem)").matches ? "phone" : "computer";
    const list = (ads ?? []).filter((ad) => key.split(",").includes(ad.place) && (ad.device === "all" || ad.device === device));
    (async () => {
      const here = list.some((ad) => ad.countries.length) ? await getCountry() : "";
      if (!gone) setShown(list.filter((ad) => !ad.countries.length || ad.countries.includes(here)));
    })();
    return () => { gone = true; };
  }, [ads, key]);
  return shown;
}

/** The code of the network runs in a closed frame: it cannot read or change this page. */
export function AdPlace({ t, ads, place }: { t: Words; ads?: Ad[]; place: Ad["place"] }) {
  const shown = useAds(ads, [place]);
  if (!shown.length) return null;
  return (
    <aside className="ads" aria-label={t.ad}>
      {shown.map((ad) => (
        <div key={ad.id} style={{ width: ad.width }}>
          <small>{t.ad}</small>
          <iframe title={t.ad} width={ad.width} height={ad.height} loading="lazy" referrerPolicy="origin"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            srcDoc={`<!doctype html><base target="_blank"><style>body{margin:0;overflow:hidden}</style>${ad.code}`} />
        </div>
      ))}
    </aside>
  );
}

type Memory = Record<string, { day: string; count: number; last: number }>;

/** Count one ad for this visitor. Return false if the limit is reached. */
export function allowed(ad: Ad) {
  try {
    const memory: Memory = JSON.parse(localStorage.getItem("ads") ?? "{}");
    const day = new Date().toISOString().slice(0, 10);
    const old = memory[ad.id]?.day === day ? memory[ad.id] : { day, count: 0, last: 0 };
    if (old.count >= ad.per_day || Date.now() - old.last < ad.gap * 60_000) return false;
    localStorage.setItem("ads", JSON.stringify({ ...memory, [ad.id]: { day, count: old.count + 1, last: Date.now() } }));
    return true;
  } catch {
    return false; // no memory, no limit: show nothing
  }
}

/** Universal triggers: a click on an episode or on the video opens the link of the ad in a new tab. */
export function ClickAds({ ads }: { ads?: Ad[] }) {
  const shown = useAds(ads, ["episode_click", "video_click"]);
  useEffect(() => {
    if (!shown.length) return;
    const click = (event: MouseEvent) => {
      const target = event.target as Element;
      const place = target.closest(".numbers a") ? "episode_click" : target.closest(".screen video") ? "video_click" : "";
      const ad = place && shown.find((item) => item.place === place && allowed(item));
      if (ad) window.open(ad.url, "_blank", "noopener");
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [shown]);
  return null;
}

/** Scripts of the networks that run in the page: popunder, social bar, in-page push, push. Only the admin adds them. */
export function PageScripts({ ads }: { ads?: Ad[] }) {
  const shown = useAds(ads, ["page"]);
  useEffect(() => {
    const added: Node[] = [];
    for (const ad of shown) {
      const target = ad.location === "head" ? document.head : document.body;
      // A fragment from createContextualFragment runs its <script> elements, as the network expects.
      const fragment = document.createRange().createContextualFragment(ad.code);
      added.push(...fragment.childNodes);
      target.appendChild(fragment);
    }
    return () => added.forEach((node) => node.parentNode?.removeChild(node));
  }, [shown]);
  return null;
}
