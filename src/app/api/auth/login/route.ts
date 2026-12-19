import { NextResponse } from "next/server";
import { assertSameOrigin, encodeSession, sessionCookieOptions } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/limits";
import { getUserByEmail } from "@/lib/users";
import { loginSchema } from "@/lib/validation";
import { readJson } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = loginSchema.parse(await readJson(request));
    const user = getUserByEmail(body.email);
    if (!user) {
      return NextResponse.json(
        { error: "Unknown demo account.", code: "not_found" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    const response = NextResponse.json(
      { user },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(SESSION_COOKIE, encodeSession(user.id), sessionCookieOptions());
    return response;
  } catch (error) {
    return jsonError(error);
  }
}
