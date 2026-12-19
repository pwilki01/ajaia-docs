# Ajaia Docs

A small collaborative document editor for the Ajaia take-home. Sign in as a seeded demo user, create or import a document, format it, and share it with another demo user.

Live URL: [https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/](https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/)

## Demo accounts

Sign-in is mocked. There is no password.

- `alice@ajaia.demo` — Alice Chen
- `bob@ajaia.demo` — Bob Patel
- `carol@ajaia.demo` — Carol Nguyen

Use the account switcher to change people. Anyone with the app URL can use these accounts, so treat the shared demo data as public.

## Run locally

Requires Node.js 24 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm start
```

`SESSION_SECRET` must be set in production. `DATA_DIR` defaults to `./data` and holds the SQLite database. Seeding runs only when the database is empty, so a restart does not overwrite edits.

## Tests

```bash
npm test
npm run lint
npm run typecheck
```

## What you can do

- Create a document, rename it by editing the **Document title** field, and format text with bold, italic, underline, headings, and lists
- Click Save to store edits. A refresh reopens the last saved title and formatting. Unsaved edits are not kept.
- Import a `.txt` or `.md` file up to 256 KiB, or a `.pdf` file up to 2 MiB. The file becomes a new editable document. PDF import keeps headings, bold, italic, lists, and paragraph breaks when the file has them. Other types, blank files, and larger files are rejected and no document is created. Samples are at [`public/samples/meeting-notes.txt`](public/samples/meeting-notes.txt), [`public/samples/meeting-notes.md`](public/samples/meeting-notes.md), and [`public/samples/meeting-notes.pdf`](public/samples/meeting-notes.pdf)
- Share a document you own with another demo account as an **Editor** (can change and save) or a **Viewer** (can read, export, and comment). The owner sees **My documents**. The recipient sees **Shared with me**
- Change someone's access or revoke it from the share dialog
- Delete a document you own, from the documents list or the open document. Shared editors cannot delete it.
- Export the open document with **Export Markdown** (downloads a `.md` file) or **Export PDF** (opens the print dialog with a clean page; choose Save as PDF). Both export what is on screen, including unsaved edits.
- Open **Version history** under the editor. Every save keeps a version (the latest 30 per document). An owner or editor can click **Restore**, which loads that version into the editor; click Save to keep it.
- Open **Comments** under the editor. Anyone with access can comment. The author or the document owner can delete a comment.
- See who else has the document open (**Also viewing now**). If someone saves a newer version while you are on the page, a banner offers Reload.

Saves use a revision check. If another session saved first, the editor keeps your draft and asks you to reload.

## Out of scope

Live co-editing (merging two people's keystrokes), comments anchored to a text selection, suggestion mode, and production authentication are not included.
