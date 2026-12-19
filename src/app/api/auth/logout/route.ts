import { NextResponse } from "next/server";
import { assertSameOrigin, sessionCookieOptions } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/limits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
