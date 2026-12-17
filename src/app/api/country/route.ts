import { NextResponse, type NextRequest } from "next/server";

export const GET = (request: NextRequest) =>
  NextResponse.json({ country: request.headers.get("x-visitor-country") ?? "" }, { headers: { "Cache-Control": "no-store" } });
