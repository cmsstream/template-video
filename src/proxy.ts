import { NextResponse, type NextRequest } from "next/server";
import { hostOf, loadSite, type Site } from "@/lib/site";

// The Cloudflare Worker reads X-Site-Cache and keeps the page this number of seconds.
const PRIVATE = /^\/(api|me|report|health)(\/|$)/;

/** Files that a network needs at the root: the push service worker, or a verification file. */
function rootFile(site: Site, path: string) {
  const name = path.slice(1);
  if (!name || name.includes("/")) return null;
  const push = site.ads?.find((ad) => ad.kind === "push" && ad.file?.name === name);
  if (push?.file) {
    return new NextResponse(push.file.content, {
      headers: { "Content-Type": "text/javascript; charset=utf-8", "Service-Worker-Allowed": "/", "Cache-Control": "no-cache" },
    });
  }
  const verify = site.verify?.find((v) => v.kind === "file" && v.name === name);
  if (verify) {
    const type = name.endsWith(".html") ? "text/html" : "text/plain";
    return new NextResponse(verify.content, { headers: { "Content-Type": `${type}; charset=utf-8` } });
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/health") return NextResponse.next();
  if (path.startsWith("/_next/static/")) return NextResponse.next({ headers: { "X-Site-Cache": "86400" } });
  let site;
  try {
    site = await loadSite(hostOf(request.headers));
  } catch {
    return new NextResponse("The website does not answer. Try again later.", { status: 503 });
  }
  if (!site) return new NextResponse("This website is not online.", { status: 404 });
  const file = rootFile(site, path);
  if (file) return file;
  const open = request.method === "GET" && !PRIVATE.test(path);
  return NextResponse.next(open ? { headers: { "X-Site-Cache": "300" } } : undefined);
}
