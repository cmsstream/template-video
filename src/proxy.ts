import { NextResponse, type NextRequest } from "next/server";
import { hostOf, loadSite } from "@/lib/site";

// The Cloudflare Worker reads X-Site-Cache and keeps the page this number of seconds.
const PRIVATE = /^\/(api|login|register|me|report|health)(\/|$)/;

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
  const open = request.method === "GET" && !PRIVATE.test(path);
  return NextResponse.next(open ? { headers: { "X-Site-Cache": "300" } } : undefined);
}
