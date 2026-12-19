import { NextResponse } from "next/server";
import { assertSameOrigin, encodeSession, sessionCookieOptions } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { jsonError, readJson } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/limits";
import { getUserByEmail } from "@/lib/users";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = loginSchema.parse(await readJson(request));
    const user = getUserByEmail(body.email);
    if (!user) {
      throw new AppError("Unknown demo account.", 404, "not_found");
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
