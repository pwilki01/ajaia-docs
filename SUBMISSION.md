# Submission: Ajaia Docs

Phillip Wilkins, AI-Native Full Stack Developer assignment for [Ajaia](https://ajaia.ai).

## Links

- Google Drive folder (all materials): https://drive.google.com/drive/folders/1cig6-gTKs83x-ImsG3YPtxTxGWedRGGE
- Live app: https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/
- Source on GitHub: https://github.com/pwilki01/ajaia-docs
- Walkthrough video (YouTube, unlisted): https://youtu.be/zxivPm--Oxs

## Test accounts

Sign-in is mocked. On the sign-in page, click one of the seeded people. There is no password.

| Person | Email | Starting state |
| --- | --- | --- |
| Alice Chen | `alice@ajaia.demo` | Owns "Welcome to Ajaia Docs" (shared with Bob as an editor) and "Alice private notes" |
| Bob Patel | `bob@ajaia.demo` | Owns "Bob project draft"; sees Alice's welcome document under **Shared with me** |
| Carol Nguyen | `carol@ajaia.demo` | Nothing shared with her, so opening Alice's document shows the access-denied path |

Use the account menu in the top bar to switch people. To review sharing: sign in as Alice, open a document, click **Share**, choose Editor or Viewer, and pick Bob or Carol. Then switch to that person and check **Shared with me**.

The live app uses one shared demo dataset, so other reviewers' edits may be visible.

## Run locally

Requires Node.js 24 or newer.

```bash
unzip ajaia-docs-source.zip
cd ajaia-docs
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 and click a demo account. The SQLite database is created and seeded in `./data` on first run.

Tests and checks:

```bash
npm test
npm run lint
npm run typecheck
```

Production build: `npm run build` then `npm start`, with `SESSION_SECRET` set. The `Dockerfile` and `azure.yaml` are what the live Azure Container App uses.

## What is included

| File | What it is |
| --- | --- |
| `ajaia-docs-source.zip` | Full source, tests, Dockerfile, and Azure config. No `node_modules`, build output, data, or secrets |
| `README.md` | Local setup, run, and test instructions, plus the feature list |
| `ARCHITECTURE.md` | Architecture note: priorities, tradeoffs, and data model |
| `AI_WORKFLOW.md` | How AI tools were used, what was accepted or changed, and how the work was verified |
| `FAQ.md` | Short answers to likely reviewer questions |
| `WALKTHROUGH_SCRIPT.md` | Script and shot list used for the walkthrough video |
| `WALKTHROUGH_VIDEO.txt` | Walkthrough video URL |
| `SUBMISSION.md` | This file |

## What is working

Required scope, all working on the live app:

- Create, rename, edit, and save documents with bold, italic, underline, three heading levels, and bulleted and numbered lists
- Explicit Save. Saved title and formatting survive refresh and server restart
- Import `.txt`, `.md` (up to 256 KiB), and `.pdf` (up to 2 MiB) into a new editable document
- Owner sharing, **My documents** and **Shared with me** lists, and revoking access
- Access checks on the server for every read and write. People without access get an error, not the document
- Revision checks on save. A stale save gets a conflict message and a Reload button instead of overwriting someone else's work
- 42 automated tests covering documents, sharing, roles, import, routes, version history, comments, presence, and Markdown export

Optional features also working:

- **Roles:** share as Editor (can change and save) or Viewer (can read, export, and comment). The server rejects a viewer's save
- **Version history:** every save keeps a version (latest 30 per document). Owners and editors can restore one into the editor, then Save
- **Comments:** anyone with access can comment; the author or the owner can delete
- **Presence:** shows who else has the document open, and warns when someone saves a newer version while you are on the page
- **Export:** Markdown download, and PDF through the browser's print dialog
- **Delete:** owners can delete a document from the list or the editor
- Dark gray theme

## What is partial or incomplete

- **Real-time collaboration is partial.** Presence and the newer-version warning work, but two people cannot type into the same document at once. The second save gets a conflict and must reload.
- **Comments are document-level.** They are not attached to a text selection, and there is no suggestion (tracked changes) mode.
- **PDF export uses the print dialog.** The reviewer chooses Save as PDF; there is no direct PDF file download.
- **Version history has no diff view.** You see who saved each version and when, and can restore it, but not a side-by-side comparison.
- **Sign-in is mocked.** Three seeded people, no passwords, no real identity provider.
- **Single instance only.** SQLite on an Azure Files share and in-memory presence are correct for one replica, which is how the app is deployed. Scaling out needs a shared database and presence store.

## What I would build next with another 2–4 hours

1. **Live co-editing (about 2 hours).** Add Yjs with TipTap's Collaboration and CollaborationCursor extensions over a WebSocket server (Hocuspocus). That replaces conflict-and-reload with merged edits and shows live cursors, which also upgrades presence.
2. **Anchored comments (about 1 hour).** Store comments against a text range using a TipTap mark, with resolve and reopen.
3. **Real sign-in (about 1 hour).** Replace the mocked accounts with Microsoft Entra ID or Auth.js, keeping the same server-side access checks.
4. If time remains: a version diff view, and moving storage to Postgres so the app can run more than one instance.
