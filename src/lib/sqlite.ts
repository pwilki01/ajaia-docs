import { createRequire } from "node:module";

type SqliteModule = typeof import("node:sqlite");

let cached: SqliteModule | null = null;

export function loadSqlite(): SqliteModule {
  if (cached) return cached;
  const builtin = (
    process as NodeJS.Process & {
      getBuiltinModule?: (id: string) => unknown;
    }
  ).getBuiltinModule?.("node:sqlite") as SqliteModule | undefined;
  if (builtin?.DatabaseSync) {
    cached = builtin;
    return cached;
  }
  const require = createRequire(import.meta.url);
  cached = require("node:sqlite") as SqliteModule;
  return cached;
}
