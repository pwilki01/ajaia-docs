import { describe, expect, it, vi } from "vitest";
import { encodeSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/limits";

const cookieState = { value: undefined as string | undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === SESSION_COOKIE && cookieState.value
        ? { value: cookieState.value }
        : undefined,
  }),
}));

describe("document routes", () => {
  it("returns 401 without a session", async () => {
    cookieState.value = undefined;
    const { GET } = await import("@/app/api/documents/route");
    const response = await GET();
    expect(response.status).toBe(401);
  });

  it("lists owned and shared documents for Alice", async () => {
    cookieState.value = encodeSession("alice");
    const { GET } = await import("@/app/api/documents/route");
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      owned: Array<{ id: string }>;
      shared: Array<{ id: string }>;
    };
    expect(body.owned.some((doc) => doc.id === "seed-welcome")).toBe(true);
  });

  it("denies Carol access to Alice's private document", async () => {
    cookieState.value = encodeSession("carol");
    const { GET } = await import("@/app/api/documents/[id]/route");
    const response = await GET(new Request("http://localhost/api/documents/seed-alice-private"), {
      params: Promise.resolve({ id: "seed-alice-private" }),
    });
    expect(response.status).toBe(403);
  });
});
