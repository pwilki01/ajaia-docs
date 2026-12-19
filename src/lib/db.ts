import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { loadSqlite } from "./sqlite";

export type UserRow = {
  id: string;
  email: string;
  name: string;
};

export type DocumentRow = {
  id: string;
  owner_id: string;
  title: string;
  content: string;
  revision: number;
  created_at: string;
  updated_at: string;
};

export type ShareRow = {
  document_id: string;
  user_id: string;
  role: "editor" | "viewer";
};

type GlobalDb = {
  db?: DatabaseSync;
  dbPath?: string;
};

const globalStore = globalThis as typeof globalThis & GlobalDb;

function dataDir(): string {
  return process.env.DATA_DIR?.trim() || path.join(process.cwd(), "data");
}

function dbFilePath(): string {
  return path.join(dataDir(), "ajaia-docs.db");
}

function applyPragmas(db: DatabaseSync): void {
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = DELETE;");
  db.exec("PRAGMA busy_timeout = 5000;");
}

function migrate(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(id),
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      revision INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shares (
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id),
      role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
      PRIMARY KEY (document_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS document_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      saved_by TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES users(id),
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
    CREATE INDEX IF NOT EXISTS idx_shares_user ON shares(user_id);
    CREATE INDEX IF NOT EXISTS idx_versions_document ON document_versions(document_id, id);
    CREATE INDEX IF NOT EXISTS idx_comments_document ON comments(document_id, created_at);
  `);
}

const SEED_USERS: UserRow[] = [
  { id: "alice", email: "alice@ajaia.demo", name: "Alice Chen" },
  { id: "bob", email: "bob@ajaia.demo", name: "Bob Patel" },
  { id: "carol", email: "carol@ajaia.demo", name: "Carol Nguyen" },
];

function seedIfEmpty(db: DatabaseSync): void {
  const count = db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
    count: number;
  };
  if (count.count > 0) return;

  const now = new Date().toISOString();
  const insertUser = db.prepare(
    "INSERT INTO users (id, email, name) VALUES (?, ?, ?)",
  );
  const insertDoc = db.prepare(
    `INSERT INTO documents (id, owner_id, title, content, revision, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, ?, ?)`,
  );
  const insertShare = db.prepare(
    "INSERT INTO shares (document_id, user_id, role) VALUES (?, ?, ?)",
  );

  db.exec("BEGIN");
  try {
    for (const user of SEED_USERS) {
      insertUser.run(user.id, user.email, user.name);
    }
    insertDoc.run(
      "seed-welcome",
      "alice",
      "Welcome to Ajaia Docs",
      "<h1>Welcome to Ajaia Docs</h1><p>This starter document is shared with Bob so you can try the sharing flow.</p><ul><li>Create a document</li><li>Format with the toolbar</li><li>Share with a teammate</li></ul>",
      now,
      now,
    );
    insertDoc.run(
      "seed-alice-private",
      "alice",
      "Alice private notes",
      "<p>Only Alice can open this draft.</p>",
      now,
      now,
    );
    insertDoc.run(
      "seed-bob",
      "bob",
      "Bob project draft",
      "<p>Bob owns this document.</p>",
      now,
      now,
    );
    insertShare.run("seed-welcome", "bob", "editor");
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function getDb(): DatabaseSync {
  const filePath = dbFilePath();
  if (globalStore.db && globalStore.dbPath === filePath) {
    return globalStore.db;
  }
  if (globalStore.db) {
    globalStore.db.close();
    globalStore.db = undefined;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const { DatabaseSync } = loadSqlite();
  const db = new DatabaseSync(filePath);
  applyPragmas(db);
  migrate(db);
  seedIfEmpty(db);
  globalStore.db = db;
  globalStore.dbPath = filePath;
  return db;
}

export function closeDb(): void {
  if (globalStore.db) {
    globalStore.db.close();
    globalStore.db = undefined;
    globalStore.dbPath = undefined;
  }
}

export function withTransaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
