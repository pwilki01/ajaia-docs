import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { requireAccess } from "./documents";
import { AppError } from "./errors";
import { MAX_COMMENTS_PER_DOCUMENT, PRESENCE_TTL_MS } from "./limits";
import type {
  DocumentComment,
  PresenceState,
  PublicUser,
  VersionDetail,
  VersionSummary,
} from "./types";
import { getUserById } from "./users";

type VersionRow = {
  id: number;
  revision: number;
  title: string;
  content: string;
  saved_by: string;
  created_at: string;
};

type CommentRow = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
};

function requireUser(userId: string): PublicUser {
  const user = getUserById(userId);
  if (!user) {
    throw new AppError("User is missing.", 500, "data");
  }
  return user;
}

function toVersionSummary(row: VersionRow): VersionSummary {
  return {
    id: row.id,
    revision: row.revision,
    title: row.title,
    savedBy: requireUser(row.saved_by),
    createdAt: row.created_at,
  };
}

export function listVersions(documentId: string, userId: string): VersionSummary[] {
  requireAccess(documentId, userId);
  const rows = getDb()
    .prepare(
      `SELECT id, revision, title, content, saved_by, created_at
       FROM document_versions WHERE document_id = ? ORDER BY id DESC`,
    )
    .all(documentId) as VersionRow[];
  return rows.map(toVersionSummary);
}

export function getVersion(documentId: string, versionId: number, userId: string): VersionDetail {
  requireAccess(documentId, userId);
  const row = getDb()
    .prepare(
      `SELECT id, revision, title, content, saved_by, created_at
       FROM document_versions WHERE document_id = ? AND id = ?`,
    )
    .get(documentId, versionId) as VersionRow | undefined;
  if (!row) {
    throw new AppError("Version not found.", 404, "not_found");
  }
  return { ...toVersionSummary(row), content: row.content };
}

export function listComments(documentId: string, userId: string): DocumentComment[] {
  const { document } = requireAccess(documentId, userId);
  const rows = getDb()
    .prepare(
      `SELECT id, author_id, body, created_at
       FROM comments WHERE document_id = ? ORDER BY created_at ASC`,
    )
    .all(documentId) as CommentRow[];
  return rows.map((row) => ({
    id: row.id,
    author: requireUser(row.author_id),
    body: row.body,
    createdAt: row.created_at,
    canDelete: row.author_id === userId || document.owner_id === userId,
  }));
}

export function addComment(documentId: string, userId: string, body: string): DocumentComment[] {
  requireAccess(documentId, userId);
  const count = getDb()
    .prepare("SELECT COUNT(*) AS count FROM comments WHERE document_id = ?")
    .get(documentId) as { count: number };
  if (count.count >= MAX_COMMENTS_PER_DOCUMENT) {
    throw new AppError("This document has reached the comment limit.", 400, "limit");
  }
  getDb()
    .prepare(
      `INSERT INTO comments (id, document_id, author_id, body, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(randomUUID(), documentId, userId, body, new Date().toISOString());
  return listComments(documentId, userId);
}

export function deleteComment(
  documentId: string,
  commentId: string,
  userId: string,
): DocumentComment[] {
  const { document } = requireAccess(documentId, userId);
  const row = getDb()
    .prepare("SELECT author_id FROM comments WHERE id = ? AND document_id = ?")
    .get(commentId, documentId) as { author_id: string } | undefined;
  if (!row) {
    throw new AppError("Comment not found.", 404, "not_found");
  }
  if (row.author_id !== userId && document.owner_id !== userId) {
    throw new AppError("Only the author or the owner can delete this comment.", 403, "forbidden");
  }
  getDb().prepare("DELETE FROM comments WHERE id = ?").run(commentId);
  return listComments(documentId, userId);
}

type PresenceStore = { presence?: Map<string, Map<string, number>> };

const presenceStore = globalThis as typeof globalThis & PresenceStore;

function presenceMap(): Map<string, Map<string, number>> {
  presenceStore.presence ??= new Map();
  return presenceStore.presence;
}

export function touchPresence(
  documentId: string,
  userId: string,
  now: number = Date.now(),
): PresenceState {
  const { document } = requireAccess(documentId, userId);
  const viewers = presenceMap().get(documentId) ?? new Map<string, number>();
  viewers.set(userId, now);
  for (const [viewerId, seenAt] of viewers) {
    if (now - seenAt > PRESENCE_TTL_MS) viewers.delete(viewerId);
  }
  presenceMap().set(documentId, viewers);
  const others = [...viewers.keys()]
    .filter((viewerId) => viewerId !== userId)
    .map((viewerId) => getUserById(viewerId))
    .filter((user): user is PublicUser => user !== null);
  return { others, revision: document.revision };
}

export function leavePresence(documentId: string, userId: string): void {
  presenceMap().get(documentId)?.delete(userId);
}
