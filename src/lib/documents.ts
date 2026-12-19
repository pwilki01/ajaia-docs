import { randomUUID } from "node:crypto";
import { getDb, withTransaction, type DocumentRow, type ShareRow } from "./db";
import { AppError } from "./errors";
import {
  MAX_CONTENT_LENGTH,
  MAX_DOCUMENTS_PER_USER,
  MAX_TITLE_LENGTH,
  MAX_VERSIONS_PER_DOCUMENT,
} from "./limits";
import { sanitizeDocumentHtml } from "./sanitize";
import type {
  AccessRole,
  DocumentDetail,
  DocumentLists,
  DocumentSummary,
  PublicUser,
  ShareRole,
} from "./types";
import { getUserByEmail, getUserById } from "./users";

export type { AccessRole, DocumentDetail, DocumentLists, DocumentSummary };

function nowIso(): string {
  return new Date().toISOString();
}

function getDocumentRow(id: string): DocumentRow | null {
  return (
    (getDb()
      .prepare(
        `SELECT id, owner_id, title, content, revision, created_at, updated_at
         FROM documents WHERE id = ?`,
      )
      .get(id) as DocumentRow | undefined) ?? null
  );
}

function getShare(documentId: string, userId: string): ShareRow | null {
  return (
    (getDb()
      .prepare(
        "SELECT document_id, user_id, role FROM shares WHERE document_id = ? AND user_id = ?",
      )
      .get(documentId, userId) as ShareRow | undefined) ?? null
  );
}

function requireOwnerUser(ownerId: string): PublicUser {
  const owner = getUserById(ownerId);
  if (!owner) {
    throw new AppError("Document owner is missing.", 500, "data");
  }
  return owner;
}

export function accessRole(document: DocumentRow, userId: string): AccessRole | null {
  if (document.owner_id === userId) return "owner";
  const share = getShare(document.id, userId);
  return share?.role ?? null;
}

export function requireAccess(documentId: string, userId: string): {
  document: DocumentRow;
  role: AccessRole;
} {
  const document = getDocumentRow(documentId);
  if (!document) {
    throw new AppError("Document not found.", 404, "not_found");
  }
  const role = accessRole(document, userId);
  if (!role) {
    throw new AppError("You do not have access to this document.", 403, "forbidden");
  }
  return { document, role };
}

function shareCount(documentId: string): number {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM shares WHERE document_id = ?")
    .get(documentId) as { count: number };
  return row.count;
}

function toSummary(document: DocumentRow, role: AccessRole): DocumentSummary {
  return {
    id: document.id,
    title: document.title,
    owner: requireOwnerUser(document.owner_id),
    role,
    updatedAt: document.updated_at,
    sharedWithCount: shareCount(document.id),
  };
}

function listShares(documentId: string): Array<{ user: PublicUser; role: "editor" | "viewer" }> {
  const rows = getDb()
    .prepare("SELECT document_id, user_id, role FROM shares WHERE document_id = ?")
    .all(documentId) as ShareRow[];
  return rows.map((row) => {
    const user = getUserById(row.user_id);
    if (!user) {
      throw new AppError("Shared user is missing.", 500, "data");
    }
    return { user, role: row.role };
  });
}

export function listDocuments(userId: string): DocumentLists {
  const ownedRows = getDb()
    .prepare(
      `SELECT id, owner_id, title, content, revision, created_at, updated_at
       FROM documents WHERE owner_id = ? ORDER BY updated_at DESC`,
    )
    .all(userId) as DocumentRow[];
  const sharedRows = getDb()
    .prepare(
      `SELECT d.id, d.owner_id, d.title, d.content, d.revision, d.created_at, d.updated_at, s.role
       FROM documents d
       INNER JOIN shares s ON s.document_id = d.id
       WHERE s.user_id = ?
       ORDER BY d.updated_at DESC`,
    )
    .all(userId) as Array<DocumentRow & { role: "editor" | "viewer" }>;

  return {
    owned: ownedRows.map((row) => toSummary(row, "owner")),
    shared: sharedRows.map((row) => toSummary(row, row.role)),
  };
}

export function getDocument(documentId: string, userId: string): DocumentDetail {
  const { document, role } = requireAccess(documentId, userId);
  return {
    ...toSummary(document, role),
    content: document.content,
    revision: document.revision,
    shares: role === "owner" ? listShares(document.id) : [],
  };
}

export function createDocument(
  userId: string,
  input: { title?: string; content?: string },
): DocumentDetail {
  const count = getDb()
    .prepare("SELECT COUNT(*) AS count FROM documents WHERE owner_id = ?")
    .get(userId) as { count: number };
  if (count.count >= MAX_DOCUMENTS_PER_USER) {
    throw new AppError("This demo account has reached the document limit.", 400, "limit");
  }

  const title = input.title?.trim() || "Untitled document";
  if (title.length > MAX_TITLE_LENGTH) {
    throw new AppError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`, 400, "invalid");
  }
  const content = sanitizeDocumentHtml(input.content ?? "<p></p>") || "<p></p>";
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new AppError("Document content is too large.", 400, "too_large");
  }

  const id = randomUUID();
  const timestamp = nowIso();
  withTransaction(() => {
    getDb()
      .prepare(
        `INSERT INTO documents (id, owner_id, title, content, revision, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(id, userId, title, content, timestamp, timestamp);
    recordVersion({ documentId: id, revision: 1, title, content, savedBy: userId, createdAt: timestamp });
  });
  return getDocument(id, userId);
}

function recordVersion(version: {
  documentId: string;
  revision: number;
  title: string;
  content: string;
  savedBy: string;
  createdAt: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO document_versions (document_id, revision, title, content, saved_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    version.documentId,
    version.revision,
    version.title,
    version.content,
    version.savedBy,
    version.createdAt,
  );
  db.prepare(
    `DELETE FROM document_versions
     WHERE document_id = ? AND id NOT IN (
       SELECT id FROM document_versions WHERE document_id = ? ORDER BY id DESC LIMIT ?
     )`,
  ).run(version.documentId, version.documentId, MAX_VERSIONS_PER_DOCUMENT);
}

function hasVersions(documentId: string): boolean {
  return (
    getDb()
      .prepare("SELECT 1 AS found FROM document_versions WHERE document_id = ? LIMIT 1")
      .get(documentId) !== undefined
  );
}

export function updateDocument(
  documentId: string,
  userId: string,
  input: { title?: string; content?: string; revision: number },
): DocumentDetail {
  return withTransaction(() => {
    const { document, role } = requireAccess(documentId, userId);
    if (role !== "owner" && role !== "editor") {
      throw new AppError("You can view this document but not edit it.", 403, "forbidden");
    }
    if (document.revision !== input.revision) {
      throw new AppError(
        "This document changed since you opened it. Reload to see the latest version.",
        409,
        "conflict",
      );
    }

    const title = input.title !== undefined ? input.title.trim() : document.title;
    if (!title) {
      throw new AppError("Title is required.", 400, "invalid");
    }
    if (title.length > MAX_TITLE_LENGTH) {
      throw new AppError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`, 400, "invalid");
    }
    const content =
      input.content !== undefined
        ? sanitizeDocumentHtml(input.content) || "<p></p>"
        : document.content;
    if (content.length > MAX_CONTENT_LENGTH) {
      throw new AppError("Document content is too large.", 400, "too_large");
    }

    if (!hasVersions(documentId)) {
      recordVersion({
        documentId,
        revision: document.revision,
        title: document.title,
        content: document.content,
        savedBy: document.owner_id,
        createdAt: document.updated_at,
      });
    }

    const timestamp = nowIso();
    const result = getDb()
      .prepare(
        `UPDATE documents
         SET title = ?, content = ?, revision = revision + 1, updated_at = ?
         WHERE id = ? AND revision = ?`,
      )
      .run(title, content, timestamp, documentId, input.revision);

    if (Number(result.changes) !== 1) {
      throw new AppError(
        "This document changed since you opened it. Reload to see the latest version.",
        409,
        "conflict",
      );
    }
    recordVersion({
      documentId,
      revision: input.revision + 1,
      title,
      content,
      savedBy: userId,
      createdAt: timestamp,
    });
    return getDocument(documentId, userId);
  });
}

export function shareDocument(
  documentId: string,
  ownerId: string,
  email: string,
  shareRole: ShareRole = "editor",
): DocumentDetail {
  const { document, role } = requireAccess(documentId, ownerId);
  if (role !== "owner") {
    throw new AppError("Only the owner can share this document.", 403, "forbidden");
  }
  const recipient = getUserByEmail(email);
  if (!recipient) {
    throw new AppError("No demo user exists with that email.", 404, "not_found");
  }
  if (recipient.id === document.owner_id) {
    throw new AppError("You already own this document.", 400, "bad_request");
  }

  getDb()
    .prepare(
      `INSERT INTO shares (document_id, user_id, role)
       VALUES (?, ?, ?)
       ON CONFLICT(document_id, user_id) DO UPDATE SET role = excluded.role`,
    )
    .run(documentId, recipient.id, shareRole);

  return getDocument(documentId, ownerId);
}

export function deleteDocument(documentId: string, userId: string): void {
  const { role } = requireAccess(documentId, userId);
  if (role !== "owner") {
    throw new AppError("Only the owner can delete this document.", 403, "forbidden");
  }
  getDb().prepare("DELETE FROM documents WHERE id = ?").run(documentId);
}

export function revokeShare(
  documentId: string,
  ownerId: string,
  recipientId: string,
): DocumentDetail {
  const { role } = requireAccess(documentId, ownerId);
  if (role !== "owner") {
    throw new AppError("Only the owner can change sharing.", 403, "forbidden");
  }
  getDb()
    .prepare("DELETE FROM shares WHERE document_id = ? AND user_id = ?")
    .run(documentId, recipientId);
  return getDocument(documentId, ownerId);
}
