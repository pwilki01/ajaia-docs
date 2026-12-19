import { getDb, type UserRow } from "./db";

export type PublicUser = {
  id: string;
  email: string;
  name: string;
};

function toPublic(row: UserRow): PublicUser {
  return { id: row.id, email: row.email, name: row.name };
}

export function listUsers(): PublicUser[] {
  const rows = getDb()
    .prepare("SELECT id, email, name FROM users ORDER BY name")
    .all() as UserRow[];
  return rows.map(toPublic);
}

export function getUserById(id: string): PublicUser | null {
  const row = getDb()
    .prepare("SELECT id, email, name FROM users WHERE id = ?")
    .get(id) as UserRow | undefined;
  return row ? toPublic(row) : null;
}

export function getUserByEmail(email: string): PublicUser | null {
  const row = getDb()
    .prepare("SELECT id, email, name FROM users WHERE email = ?")
    .get(email.trim().toLowerCase()) as UserRow | undefined;
  return row ? toPublic(row) : null;
}
