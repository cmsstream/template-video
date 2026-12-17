import type { NextRequest } from "next/server";
import { catalog, getSite, type Title } from "@/lib/site";

/** The saved titles and the history, with their names and covers. */
export async function GET(request: NextRequest) {
  const site = await getSite();
  const headers = {
    Authorization: `Bearer ${site.backend.key}`,
    "X-Website-Id": String(site.backend.website),
    "X-User-Token": request.cookies.get("token")?.value ?? "",
  };
  const ask = (path: string) =>
    fetch(`${site.backend.url}/${path}`, { headers, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  try {
    const answers = await Promise.all(["me", "history", "favorites"].map(ask));
    const bad = answers.find((answer) => !answer.ok);
    if (bad) return Response.json({}, { status: bad.status });
    const [me, history, favorites] = await Promise.all(answers.map((answer) => answer.json()));
    const load = async (rows: { title_id: number }[]) =>
      (await Promise.all(rows.slice(0, 24).map((row) => catalog<Title>(site, `titles/${row.title_id}`)))).filter(Boolean);
    const [recent, saved] = await Promise.all([load(history), load(favorites)]);
    return Response.json({ name: me.username, recent, saved }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({}, { status: 503 });
  }
}
