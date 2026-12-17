import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import { AdPlace, ClickAds, PageScripts } from "@/components/ads";
import Link from "next/link";
import { AgeGate } from "@/components/visitor";
import { inkOn } from "@/lib/color";
import { getSite } from "@/lib/site";
import { wordsFor } from "@/lib/text";
import "./globals.css";

const font = Alexandria({ subsets: ["latin", "arabic"], variable: "--font", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
    metadataBase: new URL(`https://${site.host}`),
    title: { default: site.name, template: `%s | ${site.name}` },
    description: site.description,
    icons: site.icon_url ? { icon: site.icon_url } : undefined,
    openGraph: { siteName: site.name, type: "website", locale: site.language },
    other: {
      ...(site.age_group === "18" ? { rating: "adult" } : {}),
      // Verification of the ad networks: <meta name="..." content="...">
      ...Object.fromEntries((site.verify ?? []).filter((v) => v.kind === "meta").map((v) => [v.name, v.content])),
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getSite()).color };
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const t = wordsFor(site.language);
  const colors = { "--brand": site.color, "--brand-ink": inkOn(site.color) } as React.CSSProperties;
  return (
    <html lang={site.language} dir={site.language === "ar" ? "rtl" : "ltr"} data-theme={site.dark ? "dark" : "light"} className={font.variable} style={colors}>
      <body>
        {site.age_group === "18" && <AgeGate t={t} />}
        <header className="top">
          <Link className="name" href="/" prefetch={false}>
            {site.logo_url ? <img src={site.logo_url} alt={site.name} /> : site.name}
          </Link>
          <form action="/search" role="search">
            <input type="search" name="q" aria-label={t.searchFor} placeholder={t.searchFor} minLength={2} maxLength={100} required />
            <button>{t.find}</button>
          </form>
          <nav><Link href="/me" prefetch={false}>{t.account}</Link></nav>
        </header>
        <AdPlace t={t} ads={site.ads} place="header" />
        <main>{children}</main>
        <AdPlace t={t} ads={site.ads} place="footer" />
        <ClickAds ads={site.ads} />
        <PageScripts ads={site.ads} />
        <footer className="foot">
          <p>{site.name}</p>
          <Link href="/report" prefetch={false}>{t.report}</Link>
          <Link href="/legal" prefetch={false}>{t.legal}</Link>
          <a href={`mailto:${site.contact}`}>{t.contact}</a>
        </footer>
      </body>
    </html>
  );
}
