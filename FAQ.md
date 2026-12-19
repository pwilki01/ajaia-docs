# FAQ

**Is this real authentication?**
No. Reviewers click a seeded account. The session is a signed cookie so the server knows which demo user is calling. There is no password and no production identity provider.

**Where is the data stored?**
In a SQLite file under `DATA_DIR`. A restart reopens that file. Seeding runs only when the database is empty.

**What can I import?**
`.txt` and `.md` files up to 256 KiB, and `.pdf` files up to 2 MiB. The imported file becomes an editable document titled from the filename. Other types, blank files, and oversized files are rejected, and no document is created. PDF import keeps headings, bold, italic, lists, and paragraph breaks when the file contains that structure. A scanned PDF with no text is rejected.

**How do I rename a document?**
Open the document and edit the **Document title** field at the top, then click **Save**. The new name shows on the documents list after that save.

**Who can open a document?**
The owner and anyone the owner shared it with. Everyone else gets an access error. An editor can change the document and cannot manage sharing. A viewer can read, export, and comment, but cannot save.

**How do I delete a document?**
The owner can click **Delete** on the documents list or on the open document, then confirm. The document and its shares are removed. An editor cannot delete a document they do not own.

**What happens if two people save?**
Each save sends the revision it started from. If the document already moved on, the save returns a conflict. The draft stays on screen and the editor offers Reload. This is not live co-editing.

**Why can anyone with the URL edit the demo?**
The demo uses one shared dataset so sharing works across browsers. The tradeoff is that the seeded accounts are public. Document count and size are capped.

**Does the editor save by itself?**
No. Click **Save**. Until then the status reads Unsaved, and a refresh brings back the last saved document.

**How do I get an older version back?**
Open **Version history** under the editor and click **Restore** on the version you want. It loads into the editor as unsaved changes. Click Save to keep it, or Reload to discard it.

**How do I know someone else is in the document?**
The line under the title shows **Also viewing now** with their name. If they save while you are on the page, a banner offers Reload.

**Can I export a document?**
Yes. **Export Markdown** downloads a `.md` file. **Export PDF** opens the print dialog with a clean page; choose Save as PDF.

**What was left out?**
Live co-editing, comments anchored to a text selection, suggestion mode, DOCX import, and production auth.
