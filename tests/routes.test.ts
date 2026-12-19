import { describe, expect, it, vi } from "vitest";
import { encodeSession } from "@/lib/auth";
import { MAX_IMPORT_BYTES, SESSION_COOKIE } from "@/lib/limits";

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

  it("rejects a broken create body instead of creating an untitled document", async () => {
    cookieState.value = encodeSession("alice");
    const { GET, POST } = await import("@/app/api/documents/route");
    const before = (await (await GET()).json()) as { owned: Array<{ id: string }> };
    const response = await POST(
      new Request("http://localhost/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Host: "localhost",
        },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
    const after = (await (await GET()).json()) as { owned: Array<{ id: string }> };
    expect(after.owned).toHaveLength(before.owned.length);
  });

  it("rejects an oversized import before creating a document", async () => {
    cookieState.value = encodeSession("alice");
    const { POST } = await import("@/app/api/documents/import/route");
    const form = new FormData();
    form.set(
      "file",
      new File([new Uint8Array(MAX_IMPORT_BYTES + 1).fill(97)], "big.txt", {
        type: "text/plain",
      }),
    );
    const response = await POST(
      new Request("http://localhost/api/documents/import", {
        method: "POST",
        headers: { Origin: "http://localhost", Host: "localhost" },
        body: form,
      }),
    );
    expect(response.status).toBe(400);
  });

  it("returns 400 when an import request has no file form", async () => {
    cookieState.value = encodeSession("alice");
    const { POST } = await import("@/app/api/documents/import/route");
    const response = await POST(
      new Request("http://localhost/api/documents/import", {
        method: "POST",
        headers: { Origin: "http://localhost", Host: "localhost" },
        body: "not a form",
      }),
    );
    expect(response.status).toBe(400);
  });

  it("lets the owner delete a document and rejects an editor", async () => {
    cookieState.value = encodeSession("alice");
    const { POST } = await import("@/app/api/documents/route");
    const created = await POST(
      new Request("http://localhost/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost",
          Host: "localhost",
        },
        body: JSON.stringify({ title: "Route delete" }),
      }),
    );
    expect(created.status).toBe(201);
    const body = (await created.json()) as { document: { id: string } };
    const { shareDocument } = await import("@/lib/documents");
    shareDocument(body.document.id, "alice", "bob@ajaia.demo");

    cookieState.value = encodeSession("bob");
    const { DELETE, GET } = await import("@/app/api/documents/[id]/route");
    const denied = await DELETE(
      new Request(`http://localhost/api/documents/${body.document.id}`, {
        method: "DELETE",
        headers: { Origin: "http://localhost", Host: "localhost" },
      }),
      { params: Promise.resolve({ id: body.document.id }) },
    );
    expect(denied.status).toBe(403);

    cookieState.value = encodeSession("alice");
    const deleted = await DELETE(
      new Request(`http://localhost/api/documents/${body.document.id}`, {
        method: "DELETE",
        headers: { Origin: "http://localhost", Host: "localhost" },
      }),
      { params: Promise.resolve({ id: body.document.id }) },
    );
    expect(deleted.status).toBe(200);
    const missing = await GET(new Request(`http://localhost/api/documents/${body.document.id}`), {
      params: Promise.resolve({ id: body.document.id }),
    });
    expect(missing.status).toBe(404);
  });

  it("denies Carol access to Alice's private document", async () => {
    cookieState.value = encodeSession("carol");
    const { GET } = await import("@/app/api/documents/[id]/route");
    const response = await GET(new Request("http://localhost/api/documents/seed-alice-private"), {
      params: Promise.resolve({ id: "seed-alice-private" }),
    });
    expect(response.status).toBe(403);
  });

  it("blocks a cross-site mutation that omits Origin", async () => {
    cookieState.value = encodeSession("alice");
    const { POST } = await import("@/app/api/documents/route");
    const response = await POST(
      new Request("http://localhost/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Host: "localhost",
          "Sec-Fetch-Site": "cross-site",
        },
        body: JSON.stringify({}),
      }),
    );
    expect(response.status).toBe(403);
  });

  it("blocks a mutation that omits both Origin and Sec-Fetch-Site", async () => {
    cookieState.value = encodeSession("alice");
    const { POST } = await import("@/app/api/documents/route");
    const response = await POST(
      new Request("http://localhost/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Host: "localhost",
        },
        body: JSON.stringify({}),
      }),
    );
    expect(response.status).toBe(403);
  });
});
