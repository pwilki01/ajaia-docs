import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";
import { closeDb } from "@/lib/db";

beforeEach(() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ajaia-docs-"));
  process.env.DATA_DIR = dir;
  process.env.SESSION_SECRET = "test-secret";
  closeDb();
});

afterEach(() => {
  closeDb();
  if (process.env.DATA_DIR) {
    fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
  }
});
