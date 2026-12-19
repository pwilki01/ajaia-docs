"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { AccountSwitcher } from "@/components/AccountSwitcher";
import { EditorToolbar } from "@/components/EditorToolbar";
import { ShareModal } from "@/components/ShareModal";
import {
  api,
  ApiError,
  type DocumentDetail,
  type PublicUser,
} from "@/lib/client";

type SaveState = "idle" | "saving" | "saved" | "error" | "conflict";

export function EditorWorkspace({
  documentId,
  user,
  demoUsers,
  onUserChange,
}: {
  documentId: string;
  user: PublicUser;
  demoUsers: PublicUser[];
  onUserChange: (user: PublicUser) => void;
}) {
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [title, setTitle] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const revisionRef = useRef(1);
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const canEdit = document?.role === "owner" || document?.role === "editor";

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
    ],
    editable: false,
    content: "<p></p>",
    onUpdate: () => {
      dirtyRef.current = true;
      scheduleSave();
    },
  });

  const load = useCallback(async () => {
    const result = await api<{ document: DocumentDetail }>(`/api/documents/${documentId}`);
    setDocument(result.document);
    setTitle(result.document.title);
    revisionRef.current = result.document.revision;
    dirtyRef.current = false;
    setSaveState("saved");
    setSaveError(null);
    editor?.commands.setContent(result.document.content, { emitUpdate: false });
    editor?.setEditable(result.document.role === "owner" || result.document.role === "editor");
  }, [documentId, editor]);

  useEffect(() => {
    load().catch((err: unknown) => {
      setLoadError(err instanceof Error ? err.message : "Could not open this document.");
    });
  }, [load, user.id]);

  const save = useCallback(async () => {
    if (!document || !editor || !canEdit || savingRef.current) return;
    if (saveState === "conflict") return;
    savingRef.current = true;
    setSaveState("saving");
    setSaveError(null);
    try {
      const result = await api<{ document: DocumentDetail }>(`/api/documents/${documentId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          content: editor.getHTML(),
          revision: revisionRef.current,
        }),
      });
      revisionRef.current = result.document.revision;
      setDocument(result.document);
      dirtyRef.current = false;
      setSaveState("saved");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setSaveState("conflict");
        setSaveError(err.message);
      } else {
        setSaveState("error");
        setSaveError(err instanceof Error ? err.message : "Save failed.");
      }
    } finally {
      savingRef.current = false;
    }
  }, [canEdit, document, documentId, editor, saveState, title]);

  const scheduleSave = useCallback(() => {
    if (!canEdit) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void save();
    }, 700);
  }, [canEdit, save]);

  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  const statusLabel = useMemo(() => {
    if (saveState === "saving") return "Saving…";
    if (saveState === "saved") return "Saved";
    if (saveState === "error") return "Save failed";
    if (saveState === "conflict") return "Conflict";
    return "Ready";
  }, [saveState]);

  if (loadError) {
    return (
      <main className="page">
        <section className="card">
          <p className="banner banner-error">{loadError}</p>
          <Link href="/">Back to documents</Link>
        </section>
      </main>
    );
  }

  if (!document) {
    return (
      <main className="page">
        <p className="muted">Opening document…</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Link href="/">
            <strong>Ajaia Docs</strong>
          </Link>
          <span>
            {document.role === "owner" ? "You own this document" : `Shared by ${document.owner.name}`}
          </span>
        </div>
        <AccountSwitcher
          user={user}
          demoUsers={demoUsers}
          onSwitched={async (next) => {
            if (dirtyRef.current) await save();
            onUserChange(next);
          }}
        />
      </header>
      <main className="editor-page">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <input
            className="title-input"
            value={title}
            disabled={!canEdit}
            onChange={(event) => {
              setTitle(event.target.value);
              dirtyRef.current = true;
              scheduleSave();
            }}
          />
          <div className="row">
            <span
              className={
                saveState === "error" || saveState === "conflict"
                  ? "status-error"
                  : saveState === "saving"
                    ? "status-saving"
                    : "status-saved"
              }
            >
              {statusLabel}
            </span>
            {canEdit ? (
              <button className="btn btn-primary" onClick={() => void save()}>
                Save
              </button>
            ) : null}
            {document.role === "owner" ? (
              <button className="btn" onClick={() => setShareOpen(true)}>
                Share
              </button>
            ) : null}
          </div>
        </div>
        {saveError ? (
          <div className={`banner ${saveState === "conflict" ? "banner-warn" : "banner-error"}`}>
            {saveError}{" "}
            {saveState === "error" ? (
              <button className="btn" onClick={() => void save()}>
                Retry
              </button>
            ) : null}
            {saveState === "conflict" ? (
              <button className="btn" onClick={() => void load()}>
                Reload
              </button>
            ) : null}
          </div>
        ) : null}
        <EditorToolbar editor={editor} disabled={!canEdit} />
        <div className="editor-surface">
          <EditorContent editor={editor} />
        </div>
      </main>
      {shareOpen ? (
        <ShareModal
          document={document}
          demoUsers={demoUsers}
          currentUser={user}
          onClose={() => setShareOpen(false)}
          onUpdated={setDocument}
        />
      ) : null}
    </div>
  );
}
