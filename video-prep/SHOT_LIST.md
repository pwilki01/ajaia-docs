# Shot list and edit order

**Finished runtime:** 3:00–5:00, target about 4:00.  
**YouTube visibility:** Unlisted.  
**Live URL:** https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/  
**Generated footage:** optional, labeled, never the product. Recommended cut uses none.

The assignment cut is three blocks, in this order:

1. Real on-camera intro of Phillip
2. Screen recording of the reviewer path in the actual app
3. Real on-camera outro of Phillip

---

## Capture checklist

Record these sources before editing.

| ID | Source | What to capture | Required |
| --- | --- | --- | --- |
| CAM-01 | Real camera | Phillip intro from `INTRO_SCRIPT.md`, 12–18s | Yes |
| SCR-01 | Screen recording | Login: Continue as Alice Chen | Yes |
| SCR-02 | Screen recording | Dashboard: My documents vs Shared with me | Yes |
| SCR-03 | Screen recording | New document, rename, TipTap formatting | Yes |
| SCR-04 | Screen recording | Saving… then Saved; optional Save click | Yes |
| SCR-05 | Screen recording | Browser refresh; title and body persist | Yes |
| SCR-06 | Screen recording | Import `.txt` (`meeting-notes.txt`, up to 256 KiB) | Yes |
| SCR-07 | Screen recording | Alice shares with Bob Patel | Yes |
| SCR-08 | Screen recording | Switch to Bob; Shared with me; Bob edits | Yes |
| SCR-09 | Screen recording | Switch to Carol; paste URL; access denied | Yes |
| SCR-10 | Screen recording | Alice revokes Bob; Bob loses access | Yes |
| SCR-11 | Screen recording | Two tabs; stale save; conflict banner; Reload | Yes |
| CAM-02 | Real camera | Phillip outro from `INTRO_SCRIPT.md`, 12–18s | Yes |
| GEN-01 | Grok Imagine, 1–15s | Optional B-roll, labeled Generated B-roll | No |

Do not generate Phillip, a lookalike, or the app UI. Skip GEN-01. Grok Imagine cannot render the product, and Sora rejects real people and face photos.

---

## Edit order

### 1. Real intro — 0:00 to ~0:22

- **Picture:** CAM-01 only. Phillip on camera.
- **Audio:** Phillip’s own voice.
- **Do not** open on generated office B-roll, an avatar, or a mock UI.
- Hard cut to the login screen.

### 2. Screen recording of the reviewer path — ~0:22 to ~3:50

Play the actual app, in reviewer order:

1. **SCR-01** Sign in as Alice Chen. No password.
2. **SCR-02** My documents, then Shared with me.
3. **SCR-03 / SCR-04** Create, rename, format (bold, italic, underline, H1–H3, bullets, numbered lists), then click Save.
4. **SCR-05** Refresh. Edits are still there.
5. **SCR-06** Import `.txt`.
6. **SCR-07 / SCR-08** Owner shares with seeded teammate Bob. Bob’s Shared with me. Bob can edit.
7. **SCR-09** Carol Nguyen is denied.
8. **SCR-10** Alice revokes Bob.
9. **SCR-11** Revision conflict, then Reload.

Keep the cursor visible. Trim waiting, keep the clicks that prove the feature. Voiceover follows `WALKTHROUGH_SCRIPT.md`.

If GEN-01 is used, place at most one labeled generated clip at the top of this block, then go straight to SCR-01. The generated clip is atmosphere, not the demo.

### 3. Decision / AI notes — ~3:50 to ~4:10

- **Picture:** CAM-02. Phillip back on camera, or a plain card listing shipped vs deferred.
- **Spoken points:** mocked demo sign-in; persistence, sharing, and conflict checks are real; also built: Markdown and PDF export, comments, version history, viewer roles, and presence; deferred items are live co-editing and production auth; AI helped with the build, and Phillip checked this path in the running app.
- End. No fake product montage.

---

## Suggested YouTube chapters

```
0:00 Intro
0:22 Sign in and lists
0:58 Create, format, and save
1:38 Refresh
1:52 Import a text file
2:12 Share with a teammate
2:48 Access denied and revoke
3:28 Conflict reload
3:50 Decisions and scope
```

Adjust timestamps after the picture is locked. Keep the chapter order the same as the edit order.

---

## Assembly notes

- Total picture time should stay inside 3 to 5 minutes.
- Burn in `Generated B-roll` on any Imagine clip. Do not burn that label on CAM-01, CAM-02, or the screen recording.
- Put the live app URL in the YouTube description: https://ajaia-docs-pw.lemonglacier-f87c39e2.centralus.azurecontainerapps.io/
- Export 16:9, 1080p if the source allows it. Upload Unlisted.

## Recommended cut, in five lines

1. Open on Phillip’s real 15–25 second camera intro, with no generated stand-in.
2. Hard-cut to a screen recording of the live app: Alice signs in, then the dashboard lists.
3. Show create, rename, TipTap formatting, Save, refresh, and file import on the real UI.
4. Show share with Bob, Carol denied, revoke, then a two-tab revision conflict and Reload.
5. Close on decision and AI notes; skip generated B-roll; upload the 4-minute cut as Unlisted.
