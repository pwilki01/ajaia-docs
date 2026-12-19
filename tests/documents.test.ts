import { describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db";
import {
  createDocument,
  getDocument,
  listDocuments,
  shareDocument,
  updateDocument,
  revokeShare,
  deleteDocument,
} from "@/lib/documents";
import { AppError } from "@/lib/errors";

describe("documents", () => {
  it("creates, renames, and preserves formatting after reopening the database", () => {
    const created = createDocument("alice", { title: "Launch plan" });
    const saved = updateDocument(created.id, "alice", {
      title: "Launch plan v2",
      content: "<h1>Launch</h1><p><strong>Bold</strong> <em>italic</em> <u>under</u></p><ul><li>One</li></ul>",
      revision: created.revision,
    });
    expect(saved.title).toBe("Launch plan v2");
    expect(saved.content).toContain("<strong>Bold</strong>");

    closeDb();
    const reopened = getDocument(created.id, "alice");
    expect(reopened.title).toBe("Launch plan v2");
    expect(reopened.content).toContain("<h1>Launch</h1>");
    expect(reopened.content).toContain("<u>under</u>");
  });

  it("strips script tags and event handlers on save", () => {
    const created = createDocument("alice", { title: "Unsafe" });
    const saved = updateDocument(created.id, "alice", {
      content: `<p onclick="alert(1)">Hi</p><script>alert(1)</script><img src=x onerror=alert(1)>`,
      revision: created.revision,
    });
    expect(saved.content).toContain("Hi");
    expect(saved.content).not.toContain("script");
    expect(saved.content).not.toContain("onclick");
    expect(saved.content).not.toContain("onerror");
  });

  it("rejects an empty title in the document service", () => {
    const created = createDocument("alice", { title: "Keep me" });
    expect(() =>
      updateDocument(created.id, "alice", {
        title: "   ",
        revision: created.revision,
      }),
    ).toThrow(AppError);
    expect(getDocument(created.id, "alice").title).toBe("Keep me");
  });

  it("does not reseed over existing documents", () => {
    const db = getDb();
    db.prepare("UPDATE documents SET title = ? WHERE id = ?").run(
      "Edited welcome",
      "seed-welcome",
    );
    closeDb();
    const again = getDocument("seed-welcome", "alice");
    expect(again.title).toBe("Edited welcome");
  });

  it("rejects a stale revision instead of overwriting", () => {
    const created = createDocument("alice", { title: "Conflict" });
    updateDocument(created.id, "alice", {
      content: "<p>First</p>",
      revision: created.revision,
    });
    expect(() =>
      updateDocument(created.id, "alice", {
        content: "<p>Second</p>",
        revision: created.revision,
      }),
    ).toThrow(AppError);
    expect(getDocument(created.id, "alice").content).toContain("First");
  });
});

describe("sharing", () => {
  it("lets an owner share with Bob and lists it as shared", () => {
    const created = createDocument("alice", { title: "Shared brief" });
    shareDocument(created.id, "alice", "bob@ajaia.demo");

    const bobLists = listDocuments("bob");
    expect(bobLists.owned.some((doc) => doc.id === created.id)).toBe(false);
    expect(bobLists.shared.find((doc) => doc.id === created.id)?.role).toBe("editor");

    const edited = updateDocument(created.id, "bob", {
      content: "<p>Bob edited this.</p>",
      revision: getDocument(created.id, "bob").revision,
    });
    expect(edited.content).toContain("Bob edited this.");
    expect(() => shareDocument(created.id, "bob", "carol@ajaia.demo")).toThrow(AppError);
  });

  it("denies Carol and blocks Bob after revoke", () => {
    const created = createDocument("alice", { title: "Private then shared" });
    shareDocument(created.id, "alice", "bob@ajaia.demo");
    expect(() => getDocument(created.id, "carol")).toThrow(AppError);
    expect(() =>
      updateDocument(created.id, "carol", {
        content: "<p>Nope</p>",
        revision: 1,
      }),
    ).toThrow(AppError);

    revokeShare(created.id, "alice", "bob");
    expect(() => getDocument(created.id, "bob")).toThrow(AppError);
  });

  it("lets only the owner delete a document and removes shares", () => {
    const created = createDocument("alice", { title: "Remove me" });
    shareDocument(created.id, "alice", "bob@ajaia.demo");
    expect(() => deleteDocument(created.id, "bob")).toThrow(AppError);
    expect(() => deleteDocument(created.id, "carol")).toThrow(AppError);
    expect(getDocument(created.id, "alice").title).toBe("Remove me");

    deleteDocument(created.id, "alice");
    expect(() => getDocument(created.id, "alice")).toThrow(AppError);
    expect(listDocuments("alice").owned.some((doc) => doc.id === created.id)).toBe(false);
    expect(listDocuments("bob").shared.some((doc) => doc.id === created.id)).toBe(false);
  });

  it("rejects unknown share emails and self-sharing", () => {
    const created = createDocument("alice", { title: "Share checks" });
    expect(() => shareDocument(created.id, "alice", "nobody@example.com")).toThrow(AppError);
    expect(() => shareDocument(created.id, "alice", "alice@ajaia.demo")).toThrow(AppError);
  });
});
