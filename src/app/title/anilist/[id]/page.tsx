import { notFound, permanentRedirect } from "next/navigation";
import { catalog, getSite, number, type Title } from "@/lib/site";

/** A browser search finds an AniList ID. The CMS gives the CMS ID of the title. */
export default async function FromAniList({ params }: { params: Promise<{ id: string }> }) {
  const id = number((await params).id, 10_000_000);
  const title = id && (await catalog<Title>(await getSite(), `titles/anilist/${id}`));
  if (!title) notFound();
  permanentRedirect(`/title/${title.id}`);
}
