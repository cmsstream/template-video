import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdPlace } from "@/components/ads";
import { Episodes } from "@/components/episodes";
import { Cover } from "@/components/shelf";
import { TitleActions } from "@/components/visitor";
import { label } from "@/lib/color";
import { catalog, getSite, number, type Title } from "@/lib/site";
import { wordsFor } from "@/lib/text";

type Props = { params: Promise<{ id: string }> };

async function load({ params }: Props) {
  const id = number((await params).id, Number.MAX_SAFE_INTEGER);
  const site = await getSite();
  const title = id && (await catalog<Title>(site, `titles/${id}`));
  if (!title) notFound();
  return { site, title };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { site, title } = await load(props);
  const description = title.description?.slice(0, 155) || site.description;
  return {
    title: title.name, description, alternates: { canonical: `/title/${title.id}` },
    openGraph: { title: title.name, description, images: title.cover ? [title.cover] : undefined },
  };
}

export default async function TitlePage(props: Props) {
  const { site, title } = await load(props);
  const t = wordsFor(site.language);
  const others = [...new Set(Object.values(title.names ?? {}))].filter((name) => name !== title.name);
  return (
    <article className="title-page" style={label(title.color, site.color)}>
      <div className="side">
        <Cover title={title} first />
        <dl className="facts">
          {title.year && <div><dt>{t.year}</dt><dd>{title.year}</dd></div>}
          {!!title.episodes && <div><dt>{t.episodes}</dt><dd>{title.episodes}</dd></div>}
          {!!title.genres?.length && <div><dt>{t.genres}</dt><dd>{title.genres.join(", ")}</dd></div>}
        </dl>
      </div>
      <div className="body">
        <header className="stack">
          <h1>{title.name}</h1>
          {others.map((name) => <p key={name} className="soft"><bdi>{name}</bdi></p>)}
        </header>
        <TitleActions t={t} title={title} />
        {title.score && (
          <p>{t.score}: <strong>{title.score}/100</strong>{title.popularity ? ` (${title.popularity.toLocaleString(site.language)} ${t.users})` : ""}</p>
        )}
        {title.description && <section className="stack"><h2>{t.about}</h2><p className="prose" dir="auto">{title.description}</p></section>}
        <AdPlace t={t} ads={site.ads} place="content" />
        <Episodes t={t} id={title.id} total={title.episodes || 1} current={0} />
      </div>
    </article>
  );
}
