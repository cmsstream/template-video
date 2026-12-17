import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdPlace } from "@/components/ads";
import { Episodes } from "@/components/episodes";
import { Player } from "@/components/player";
import { label } from "@/lib/color";
import { catalog, getSite, number, type Stream, type Title } from "@/lib/site";
import { wordsFor } from "@/lib/text";

type Props = { params: Promise<{ id: string; number: string }> };

async function load({ params }: Props) {
  const values = await params;
  const id = number(values.id, Number.MAX_SAFE_INTEGER);
  const episode = number(values.number, 100_000);
  const site = await getSite();
  const title = id && episode && (await catalog<Title>(site, `titles/${id}`));
  if (!title || !episode || episode > (title.episodes || 1)) notFound();
  return { site, title, episode, t: wordsFor(site.language) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title, episode, t } = await load(props);
  return { title: `${title.name}, ${t.episode} ${episode}`, alternates: { canonical: `/watch/${title.id}/${episode}` } };
}

export default async function Watch(props: Props) {
  const { site, title, episode, t } = await load(props);
  const data = await catalog<{ streams: Stream[] }>(site, `titles/${title.id}/streams/${episode}`);
  return (
    <div className="stack" style={label(title.color, site.color)}>
      <Player key={`${title.id}-${episode}`} t={t} streams={data?.streams ?? []} title={title} episode={episode} ads={site.ads} />
      <AdPlace t={t} ads={site.ads} place="player" />
      <header>
        <h1>{title.name}</h1>
        <p>{t.episode} {episode}</p>
      </header>
      <div className="actions">
        <Link className="button quiet" href={`/title/${title.id}`} prefetch={false}>{t.about}</Link>
        <Link className="button quiet" href={`/report?title=${title.id}`} prefetch={false}>{t.report}</Link>
      </div>
      <Episodes t={t} id={title.id} total={title.episodes || 1} current={episode} />
    </div>
  );
}
