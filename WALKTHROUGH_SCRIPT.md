# Ajaia Docs walkthrough script

**Target runtime:** about 4:00 (keep the finished cut between 3:00 and 5:00).
**Upload visibility:** Unlisted.
**Live URL:** [https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/](https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/)

This script is the spoken track plus the on-screen actions. The product demo is a **screen recording of the real app**. Generated clips, if used at all, are optional B-roll and must never stand in for the UI.

---

## YouTube

**Title**

Ajaia Docs walkthrough — Phillip Wilkins take-home

**Description**

Walkthrough of Ajaia Docs, a lightweight collaborative editor built as a take-home.

Demo accounts (no password):
- Continue as Alice Chen
- Continue as Bob Patel
- Continue as Carol Nguyen

What the video covers: create and rename a document, TipTap formatting, explicit Save, refresh persistence, .txt import up to 256 KiB, owner share with a seeded teammate, My documents vs Shared with me, Carol denied, revoke, and revision-conflict reload.

Also built after the core path (visible in the editor, described in narration): Markdown and PDF export, comments, version history with restore, viewer and editor roles, and a presence indicator.

Deferred: live co-editing, comments anchored to a selection, suggestion mode, and production auth.

Live app: https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/

This upload is Unlisted. Anyone with the link can watch it. It will not appear in YouTube search or on the public channel page.

**Unlisted upload notes**

1. In YouTube Studio, set **Visibility** to **Unlisted**. Leave it off Public and off Private.
2. Confirm the Unlisted badge on the video details page before copying the link.
3. Paste the Unlisted URL into the take-home submission. Do not rely on the channel homepage.
4. Turn off monetization and ads if Studio offers those toggles.
5. Add the chapters from the shot list once the cut is locked.
6. Keep the live app URL in the description: https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/
7. Do not mark the video as a Premiere.

---

## Recording setup

- Sign-in screen, then the reviewer path below.
- Browser zoom around 110–125% so toolbar labels stay readable.
- Use the sample file from the dashboard: **Download a sample** (`meeting-notes.txt`).
- Keep a second browser tab ready for the conflict check.
- Speak over the screen recording. Pause while a click lands. Trim dead air in the edit.
- Generated B-roll is optional and labeled as generated. See `SORA_PROMPTS.md`.

---

## Timed script

### 0:00–0:18 — Real intro (on camera)

**Picture:** Phillip, recorded from `video-prep/INTRO_SCRIPT.md`.

**Spoken:**

> Hi, I'm Phillip Wilkins. This is Ajaia Docs, a small collaborative editor. I'll walk through the real app: sign in, create, format, import, and share.

**Cut** from the camera to the login screen. Hard cut. No generated “product tour” in between.

---

### 0:22–0:40 — Sign in as Alice

**On screen**

1. Open the app at https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/
2. Hold on the login card so **Ajaia Docs** and the three buttons are readable:
   - Continue as Alice Chen
   - Continue as Bob Patel
   - Continue as Carol Nguyen
3. Click **Continue as Alice Chen**.

**Spoken:**

> Reviewers sign in with seeded demo accounts. There is no password. I'll start as Alice Chen.

---

### 0:40–0:58 — Dashboard lists

**On screen**

1. Show **My documents**: Welcome to Ajaia Docs, Alice private notes.
2. Show **Shared with me** empty, or with whatever is already shared to Alice.
3. Point at **New document** and **Import .txt**. Hover **Download a sample**.

**Spoken:**

> Alice sees two lists. My documents are the ones she owns. Shared with me is anything a teammate granted her. From here she can create a document or import a text file.

---

### 0:58–1:38 — Create, rename, format, Save

**On screen**

1. Click **New document**. The editor opens on **Untitled document**.
2. Click the title field. Rename it to **Q1 kickoff**.
3. In the body, type: `Agenda for the team.`
4. Select that line. Click **H2**.
5. Type a short paragraph: `We will review the draft, then share it.`
6. Select `draft`. Click **Bold**. Select `share`. Click **Italic**. Select `review`. Click **Underline**.
7. Press Enter. Click **H1**, type `Goals`. Then **H3**, type `This week`.
8. Click **Bullets**. Add `Ship the editor` and `Confirm sharing`.
9. Click **Numbers**. Add `Open the doc` and `Save the changes`.
10. Click **Save**. The status should read **Saving…**, then **Saved**.

**Spoken:**

> I'll create a document, rename it, and use the TipTap toolbar: bold, italic, underline, headings one through three, bullets, and a numbered list. Changes stay unsaved until I click Save.

---

### 1:38–1:52 — Refresh persistence

**On screen**

1. Refresh the browser on the same document URL.
2. Show the title **Q1 kickoff** and the formatted body still there.
3. Status should return as **Saved**.

**Spoken:**

> A refresh keeps the title and the formatting. The document lives on the server, not only in this tab.

---

### 1:52–2:12 — Import a .txt file

**On screen**

1. Click **Ajaia Docs** to return to the dashboard.
2. Click **Download a sample** if the file is not already on disk.
3. Click **Import .txt** and choose `meeting-notes.txt`.
4. The imported document opens. Title comes from the filename. Body is the plain text, now editable.
5. Optionally add a heading so it is obvious the imported file is a real document.

**Spoken:**

> Import accepts UTF-8 text files up to 256 KiB. I'll bring in the sample meeting notes. That becomes a new document Alice owns, and she can format it like any other draft.

---

### 2:12–2:48 — Share with Bob, then Bob’s lists

**On screen**

1. Return to the dashboard and reopen **Q1 kickoff**, so the later conflict check uses the same document.
2. Click **Share**.
3. In the modal, click **Bob Patel** (or type `bob@ajaia.demo` and **Share**).
4. Show **People with access**: Alice Chen · owner, Bob Patel · editor.
5. Click **Close**.
6. Use the account switcher: **Signed in as** → **Bob Patel**.
7. On Bob’s dashboard, **Q1 kickoff** appears under **Shared with me**, badge **Shared · editor**, owner Alice.
8. Open it. The header reads **Shared by Alice Chen**. Bob can edit. Click in the body and add `Bob added a line.` Wait for **Saved**.

**Spoken:**

> Only the owner can share. Alice grants Bob Patel edit access. I switch to Bob. The document is in Shared with me, not in My documents. Bob can open it and save an edit.

---

### 2:48–3:08 — Carol is denied

**On screen**

1. Copy the document URL while it is open.
2. Switch to **Carol Nguyen**.
3. Paste the URL and go.
4. Hold on the error: **You do not have access to this document.**
5. Optional: open **Alice private notes** as Alice first, copy that URL, then as Carol show the same denial. One denial is enough if time is tight.

**Spoken:**

> Carol Nguyen is a seeded teammate, and she was not invited. Pasting the link as Carol fails. She cannot open the document.

---

### 3:08–3:28 — Revoke Bob

**On screen**

1. Switch back to **Alice Chen**.
2. Reopen **Q1 kickoff**. Click **Share**.
3. Next to Bob Patel · editor, click **Revoke**.
4. Close the modal.
5. Switch to **Bob Patel**. Reload the dashboard. **Q1 kickoff** is gone from **Shared with me**.
6. Paste the document URL as Bob. Access is denied.
7. Switch back to **Alice Chen** before the conflict check.

**Spoken:**

> Alice can take access back. After revoke, Bob no longer sees the document, and the old link fails.

---

### 3:28–3:50 — Revision conflict reload

**On screen**

This needs two tabs, both signed in as Alice, both on **Q1 kickoff**. Share it with Bob again first if you want Bob in this beat; two Alice tabs are simpler.

1. As Alice, open **Q1 kickoff** in Tab A.
2. Duplicate the tab so Tab B has the same document, same revision.
3. In Tab B, add `Saved from the second tab.` Wait for **Saved**.
4. Switch to Tab A. Type `Stale edit from the first tab.` Click **Save**.
5. Hold on the conflict banner: **This document changed since you opened it. Reload to see the latest version.** Status reads **Conflict**.
6. Click **Reload**. Tab A shows the second-tab save. The stale line does not overwrite it.

**Spoken:**

> Saves send the revision the editor loaded. If another tab saved first, this tab gets a conflict instead of silently overwriting. Reload pulls the latest version.

---

### 3:50–4:12 — Decisions and what was left

**On screen**

Back on Alice’s dashboard. Hold on **My documents** and **Shared with me** while these lines play. No new feature demo.

**Spoken:**

> Documents and shares are stored in SQLite. Each save checks the revision it started from. I used Cursor to build and test the editor. I chose mocked sign-in, one shared dataset, and explicit Save. The editor also has Markdown and PDF export, comments, version history, viewer roles, and a presence indicator. I left live co-editing and production login for later.

---

### 4:12–4:30 — Real outro (on camera)

**Picture:** Phillip, recorded from `video-prep/INTRO_SCRIPT.md`. No generated portrait and no generated product UI.

**Spoken:**

> That's the path I shipped. Sharing and persistence are real, and sign-in is mocked so a reviewer can switch people. I left real-time editing, comments, and production auth for later.

**End.** Hold one second on the last frame.

---

## Spoken length

The intro is about 15 seconds. The screen section is about 3 minutes 30 seconds with pauses for clicks. The outro is about 15 seconds. Total lands near 4 minutes. If the cut runs long, shorten the formatting montage and keep create, import, share, Carol denied, revoke, and conflict.

## What this video must show on the real app

Screen recording is required for create, edit, import, and share. The same recording should also show rename, Save, refresh, Carol denied, revoke, and the conflict reload, because those are part of the reviewer path.
