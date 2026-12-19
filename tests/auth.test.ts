import { describe, expect, it } from "vitest";
import { decodeSession, encodeSession } from "@/lib/auth";
import { getDb } from "@/lib/db";

describe("session cookies", () => {
  it("accepts a freshly signed session", () => {
    getDb();
    const token = encodeSession("alice");
    expect(decodeSession(token)).toBe("alice");
  });

  it("rejects a tampered session", () => {
    const token = encodeSession("alice");
    expect(decodeSession(`${token}x`)).toBeNull();
    expect(decodeSession("not-a-token")).toBeNull();
  });

  it("rejects an expired session", () => {
    const token = encodeSession("alice", Date.now() - 8 * 24 * 60 * 60 * 1000);
    expect(decodeSession(token)).toBeNull();
  });
});
