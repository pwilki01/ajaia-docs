import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { AppError } from "./errors";
import { SESSION_COOKIE, SESSION_TTL_MS } from "./limits";
import { getUserById, type PublicUser } from "./users";

type SessionPayload = {
  uid: string;
  exp: number;
};

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new AppError("SESSION_SECRET is not configured.", 500, "config");
  }
  return "ajaia-docs-dev-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function encodeSession(userId: string, now = Date.now()): string {
  const payload: SessionPayload = { uid: userId, exp: now + SESSION_TTL_MS };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSession(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (!payload.uid || typeof payload.exp !== "number" || payload.exp < now) {
      return null;
    }
    return payload.uid;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export async function readSessionUser(): Promise<PublicUser | null> {
  const jar = await cookies();
  const userId = decodeSession(jar.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return getUserById(userId);
}

export async function requireUser(): Promise<PublicUser> {
  const user = await readSessionUser();
  if (!user) {
    throw new AppError("Sign in to continue.", 401, "unauthenticated");
  }
  return user;
}

export function assertSameOrigin(request: Request): void {
  const host = request.headers.get("host");
  if (!host) {
    throw new AppError("Missing host header.", 400, "bad_request");
  }
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      throw new AppError("Invalid origin.", 403, "forbidden");
    }
    if (originHost !== host) {
      throw new AppError("Cross-origin request blocked.", 403, "forbidden");
    }
    return;
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin" || fetchSite === "none") return;
  throw new AppError("Cross-origin request blocked.", 403, "forbidden");
}
