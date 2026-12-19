# Architecture

Ajaia Docs is a Next.js App Router app with a TipTap editor and a local SQLite file. The goal was a reviewer-sized slice: create, edit, import, share, and reopen, with server-side access checks.

## Priorities

1. A shared dataset, so a document shared in one browser is visible in another. Per-browser workspaces would make the two-window demo fail.
2. Authorization on the server. The UI hides controls, and every read and write still checks the signed session against the owner or a share grant.
3. Persistence that survives a process restart. Documents, revisions, and shares live in SQLite under `DATA_DIR`.
4. Safe stored HTML. Saves go through an allow-list sanitizer. Import escapes plain text before it becomes HTML.

## Tradeoffs

- SQLite on the app host is enough for one demo instance. It is not a multi-instance database.
- Revision conflicts replace real-time merging. The later save gets `409`, keeps the draft on screen, and offers reload.
- Auth is a signed `HttpOnly` cookie for three seeded users. It is labeled as mocked.
- Sharing grants Editor or Viewer access. The server enforces it: a viewer's save returns `403`.
- Presence is an in-memory heartbeat (every 10 seconds, expires after 30). That works because the app runs as a single replica; more replicas would need a shared store.
- Version history snapshots the full document on each save and keeps the latest 30 per document. Restore loads a version into the editor instead of writing it, so saving stays explicit.
- Comments are document-level, not anchored to a text selection.
- PDF export uses the browser's print dialog with a print stylesheet, so no PDF library runs on the server.
- Import accepts `.txt` and `.md` up to 256 KiB, and `.pdf` up to 2 MiB. Markdown is converted to the editor HTML subset. PDF import keeps headings, emphasis, lists, and paragraph breaks from the text layout. Both are sanitized.

## Data

Tables: `users`, `documents`, `shares`, `document_versions`, and `comments`. A share is unique per document and user. Versions and comments are deleted with their document. The journal mode is `DELETE` so the database stays a single file that can live on the Azure app share.
