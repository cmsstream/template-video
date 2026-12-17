import { NextResponse, type NextRequest } from "next/server";
import { hostOf, loadSite } from "@/lib/site";

// Only these requests can go to the backend.
const OPEN: [string, RegExp][] = [
  ["POST", /^(login|register|reports)$/],
  ["GET", /^(me|history|favorites|titles\/\d+\/(rating|mine))$/],
  ["PUT", /^(history|favorites|ratings)\/\d+$/],
  ["DELETE", /^favorites\/\d+$/],
];
const MONTH = 30 * 24 * 60 * 60;

async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const path = (await context.params).path.join("/");
  const method = request.method;
  const fail = (status: number, detail: string) => NextResponse.json({ detail }, { status });
  if (method !== "GET") {
    const from = request.headers.get("sec-fetch-site");
    if (from && from !== "same-origin") return fail(403, "failed"); // a different website sent this
  }
  const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.SITE_HOST, path: "/" } as const;
  if (method === "POST" && path === "logout") {
    const done = new NextResponse(null, { status: 204 });
    done.cookies.set("token", "", { ...cookie, maxAge: 0 });
    done.cookies.set("user", "", { ...cookie, httpOnly: false, maxAge: 0 });
    return done;
  }
  if (method === "GET" && path === "country") return NextResponse.json({ country: request.headers.get("x-visitor-country") ?? "" });
  if (!OPEN.some(([m, pattern]) => m === method && pattern.test(path))) return fail(404, "failed");
  const site = await loadSite(hostOf(request.headers));
  if (!site) return fail(404, "failed");

  const body = method === "POST" || method === "PUT" ? await request.text() : "";
  if (body.length > 10_000) return fail(413, "failed");
  let response: Response;
  try {
    response = await fetch(`${site.backend.url}/${path}`, {
      method,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
      body: body || undefined,
      headers: {
        ...(body && { "Content-Type": "application/json" }),
        Authorization: `Bearer ${site.backend.key}`,
        "X-Website-Id": String(site.backend.website),
        "X-User-Token": request.cookies.get("token")?.value ?? "",
        "X-Visitor-IP": request.headers.get("x-visitor-ip") ?? "",
      },
    });
  } catch {
    return fail(503, "failed");
  }
  if (response.status === 204) return new NextResponse(null, { status: 204 });
  const data = await response.json().catch(() => ({ detail: "failed" }));
  if (response.ok && (path === "login" || path === "register")) {
    const done = NextResponse.json({ username: data.username });
    done.cookies.set("token", data.token, { ...cookie, maxAge: MONTH });
    done.cookies.set("user", "1", { ...cookie, httpOnly: false, maxAge: MONTH }); // the page knows: logged in
    return done;
  }
  return NextResponse.json(data, { status: response.status });
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
