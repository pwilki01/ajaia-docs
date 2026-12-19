import { describe, expect, it } from "vitest";
import {
  addComment,
  deleteComment,
  getVersion,
  leavePresence,
  listComments,
  listVersions,
  touchPresence,
} from "@/lib/collaboration";
import { createDocument, getDocument, shareDocument, updateDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { PRESENCE_TTL_MS } from "@/lib/limits";

describe("viewer role", () => {
  it("lets a viewer read but not save, and lets the owner switch them to editor", () => {
    const created = createDocument("alice", { title: "Read only" });
    shareDocument(created.id, "alice", "bob@ajaia.demo", "viewer");
    expect(getDocument(created.id, "bob").role).toBe("viewer");
    expect(() =>
      updateDocument(created.id, "bob", { content: "<p>nope</p>", revision: created.revision }),
    ).toThrow(AppError);

    const upgraded = shareDocument(created.id, "alice", "bob@ajaia.demo", "editor");
    expect(upgraded.shares).toEqual([
      expect.objectContaining({ role: "editor", user: expect.objectContaining({ id: "bob" }) }),
    ]);
    const saved = updateDocument(created.id, "bob", {
      content: "<p>now allowed</p>",
      revision: created.revision,
    });
    expect(saved.content).toBe("<p>now allowed</p>");
  });
});

describe("version history", () => {
  it("records a version per save and returns old content for restore", () => {
    const created = createDocument("alice", { title: "Versions" });
    const first = updateDocument(created.id, "alice", {
      content: "<p>first</p>",
      revision: created.revision,
    });
    updateDocument(created.id, "alice", { content: "<p>second</p>", revision: first.revision });

    const versions = listVersions(created.id, "alice");
    expect(versions.map((version) => version.revision)).toEqual([3, 2, 1]);
    const old = getVersion(created.id, versions[1].id, "alice");
    expect(old.content).toBe("<p>first</p>");
    expect(old.savedBy.id).toBe("alice");
    expect(() => listVersions(created.id, "carol")).toThrow(AppError);
  });

  it("keeps the pre-edit state of documents created before history existed", () => {
    const seeded = getDocument("seed-alice-private", "alice");
    updateDocument(seeded.id, "alice", { content: "<p>edited</p>", revision: seeded.revision });
    const versions = listVersions(seeded.id, "alice");
    expect(versions).toHaveLength(2);
    expect(getVersion(seeded.id, versions[1].id, "alice").content).toBe(seeded.content);
  });
});

describe("comments", () => {
  it("lets anyone with access comment and limits deletion to the author or owner", () => {
    const created = createDocument("alice", { title: "Discuss" });
    shareDocument(created.id, "alice", "bob@ajaia.demo", "viewer");
    const afterBob = addComment(created.id, "bob", "Looks good");
    expect(afterBob).toHaveLength(1);
    expect(afterBob[0]).toMatchObject({ body: "Looks good", canDelete: true });

    expect(() => addComment(created.id, "carol", "Let me in")).toThrow(AppError);
    const commentId = afterBob[0].id;
    addComment(created.id, "alice", "Thanks");
    const bobView = listComments(created.id, "bob");
    expect(bobView.find((comment) => comment.body === "Thanks")?.canDelete).toBe(false);
    expect(() =>
      deleteComment(created.id, bobView.find((c) => c.body === "Thanks")!.id, "bob"),
    ).toThrow(AppError);

    expect(deleteComment(created.id, commentId, "alice").map((c) => c.body)).toEqual(["Thanks"]);
  });
});

describe("presence", () => {
  it("shows other active viewers and drops them after they leave or go idle", () => {
    const created = createDocument("alice", { title: "Who is here" });
    shareDocument(created.id, "alice", "bob@ajaia.demo");
    const start = Date.now();
    touchPresence(created.id, "bob", start);
    const aliceView = touchPresence(created.id, "alice", start + 1000);
    expect(aliceView.others.map((user) => user.id)).toEqual(["bob"]);
    expect(aliceView.revision).toBe(1);

    leavePresence(created.id, "bob");
    expect(touchPresence(created.id, "alice", start + 2000).others).toEqual([]);

    touchPresence(created.id, "bob", start + 3000);
    const later = touchPresence(created.id, "alice", start + 3000 + PRESENCE_TTL_MS + 1);
    expect(later.others).toEqual([]);
    expect(() => touchPresence(created.id, "carol")).toThrow(AppError);
  });
});
