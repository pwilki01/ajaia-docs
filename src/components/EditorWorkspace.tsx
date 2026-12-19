"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DOMParser } from "@tiptap/pm/model";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { AccountSwitcher } from "@/components/AccountSwitcher";
import {
  registerSessionPrepare,
  SESSION_CANCEL_EVENT,
} from "@/components/SessionSync";
import { DocumentPanels } from "@/components/DocumentPanels";
import { EditorToolbar } from "@/components/EditorToolbar";
import { ShareModal } from "@/components/ShareModal";
import { usePresence } from "@/components/usePresence";
import {
  api,
  ApiError,
  type DocumentDetail,
  type PublicUser,
  type VersionDetail,
} from "@/lib/client";
import { documentToMarkdown, exportBaseName, exportFileName } from "@/lib/markdown-export";
import {
  roleCanEdit,
  saveAllowed,
  surfaceEditable,
  type EditorPhase,
} from "@/lib/editor-access";
import { MAX_TITLE_LENGTH } from "@/lib/limits";

type SaveState = "idle" | "saving" | "saved" | "error" | "conflict";

function titleProblem(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return "Title is required.";
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  }
  return null;
}

function replaceEditorContent(editor: Editor, html: string) {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = html;
  const parsed = DOMParser.fromSchema(editor.schema).parse(wrapper);
  const { state, view } = editor;
  const transaction = state.tr
    .replaceWith(0, state.doc.content.size, parsed.content)
    .setMeta("addToHistory", false)
    .setMeta("preventUpdate", true);
  view.dispatch(transaction);
}

export function EditorWorkspace({
  documentId,
  user,
  demoUsers,
}: {
  documentId: string;
  user: PublicUser;
  demoUsers: PublicUser[];
}) {
  const router = useRouter();
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [title, setTitle] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhaseState] = useState<EditorPhase>("open");
  const titleRef = useRef("");
  const htmlRef = useRef("<p></p>");
  const revisionRef = useRef(1);
  const dirtyRef = useRef(false);
  const loadedRef = useRef(false);
  const loadFailedRef = useRef(false);
  const lockPromiseRef = useRef<Promise<boolean> | null>(null);
  const lockEditorRef = useRef<() => Promise<boolean>>(async () => true);
  const roleRef = useRef<DocumentDetail["role"] | undefined>(undefined);
  const saveStateRef = useRef<SaveState>("idle");
  const roleCanEditRef = useRef(false);
  const phaseRef = useRef<EditorPhase>("open");
  const lockGenerationRef = useRef(0);
  const loadIdRef = useRef(0);
  const loadPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const saveChainRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const loadRef = useRef<(loadId: number) => Promise<void>>(async () => {});
  const canEdit = surfaceEditable(document?.role, phase);
  const presence = usePresence(documentId, user.id, document !== null);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: false,
        underline: false,
      }),
      Underline,
    ],
    editable: false,
    content: "<p></p>",
    onUpdate: ({ editor: current }) => {
      htmlRef.current = current.getHTML();
      dirtyRef.current = true;
      if (saveStateRef.current === "conflict") return;
      saveStateRef.current = "idle";
      setSaveState("idle");
    },
  });

  const setPhase = useCallback((next: EditorPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const currentHtml = useCallback(() => {
    if (editor && !editor.isDestroyed) return editor.getHTML();
    return htmlRef.current;
  }, [editor]);

  const applySurface = useCallback(() => {
    editor?.setEditable(surfaceEditable(roleRef.current, phaseRef.current), false);
  }, [editor]);

  const load = useCallback(
    async (loadId: number) => {
      if (!editor) return;
      const result = await api<{ document: DocumentDetail }>(`/api/documents/${documentId}`);
      if (loadId !== loadIdRef.current) return;
      if (phaseRef.current !== "open" && loadedRef.current) return;
      const nextTitle = result.document.title;
      const nextContent = result.document.content;
      roleRef.current = result.document.role;
      roleCanEditRef.current = roleCanEdit(result.document.role);
      setDocument(result.document);
      setTitle(nextTitle);
      titleRef.current = nextTitle;
      htmlRef.current = nextContent;
      revisionRef.current = result.document.revision;
      dirtyRef.current = false;
      loadedRef.current = true;
      saveStateRef.current = "saved";
      setSaveState("saved");
      setSaveError(null);
      setNotice(null);
      replaceEditorContent(editor, nextContent);
      applySurface();
    },
    [applySurface, documentId, editor],
  );

  loadRef.current = load;

  const reload = useCallback(() => {
    if (phaseRef.current !== "open") return;
    const loadId = loadIdRef.current + 1;
    loadIdRef.current = loadId;
    loadRef.current(loadId).catch((err: unknown) => {
      if (loadId !== loadIdRef.current) return;
      loadFailedRef.current = true;
      setLoadError(err instanceof Error ? err.message : "Could not open this document.");
    });
  }, []);

  useEffect(() => {
    if (!editor) return;
    const loadId = loadIdRef.current + 1;
    loadIdRef.current = loadId;
    loadedRef.current = false;
    loadFailedRef.current = false;
    setDocument(null);
    setLoadError(null);
    setShareOpen(false);
    dirtyRef.current = false;
    loadPromiseRef.current = loadRef.current(loadId).catch((err: unknown) => {
      if (loadId !== loadIdRef.current) return;
      loadFailedRef.current = true;
      setLoadError(err instanceof Error ? err.message : "Could not open this document.");
    });
  }, [documentId, editor, user.id]);

  const saveOnce = useCallback(async (): Promise<boolean> => {
    if (!saveAllowed(roleCanEditRef.current, phaseRef.current)) return !dirtyRef.current;
    if (saveStateRef.current === "conflict") return false;
    if (!dirtyRef.current) return true;
    const problem = titleProblem(titleRef.current);
    if (problem) {
      saveStateRef.current = "error";
      setSaveState("error");
      setSaveError(problem);
      return false;
    }
    const loadId = loadIdRef.current;
    saveStateRef.current = "saving";
    setSaveState("saving");
    setSaveError(null);
    const titleAtStart = titleRef.current;
    const contentAtStart = currentHtml();
    try {
      const result = await api<{ document: DocumentDetail }>(`/api/documents/${documentId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: titleAtStart,
          content: contentAtStart,
          revision: revisionRef.current,
        }),
      });
      if (loadId !== loadIdRef.current) return true;
      revisionRef.current = result.document.revision;
      setDocument((current) =>
        current
          ? {
              ...result.document,
              shares: current.shares,
              sharedWithCount: current.sharedWithCount,
              role: current.role,
              owner: current.owner,
            }
          : result.document,
      );
      const unchanged =
        titleRef.current === titleAtStart && currentHtml() === contentAtStart;
      dirtyRef.current = !unchanged;
      saveStateRef.current = unchanged ? "saved" : "idle";
      setSaveState(unchanged ? "saved" : "idle");
      setNotice(null);
      return true;
    } catch (err) {
      if (loadId !== loadIdRef.current) return false;
      if (err instanceof ApiError && err.status === 409) {
        saveStateRef.current = "conflict";
        setSaveState("conflict");
        setSaveError(err.message);
      } else {
        saveStateRef.current = "error";
        setSaveState("error");
        setSaveError(err instanceof Error ? err.message : "Save failed.");
      }
      return false;
    }
  }, [currentHtml, documentId]);

  const save = useCallback((): Promise<boolean> => {
    const next = saveChainRef.current.then(saveOnce, saveOnce);
    saveChainRef.current = next.then(
      () => true,
      () => false,
    );
    return next;
  }, [saveOnce]);

  const hasUnsavedChanges = useCallback(() => {
    return dirtyRef.current || saveStateRef.current === "saving";
  }, []);

  const unlockEditor = useCallback(() => {
    lockGenerationRef.current += 1;
    setPhase("open");
    applySurface();
  }, [applySurface, setPhase]);

  const lockEditor = useCallback(async () => {
    if (loadFailedRef.current) return true;
    if (phaseRef.current === "frozen") return !hasUnsavedChanges();
    if (lockPromiseRef.current) return lockPromiseRef.current;
    const generation = lockGenerationRef.current;
    const run = (async () => {
      if (hasUnsavedChanges() || saveStateRef.current === "conflict") {
        setSaveError("Save your changes before switching accounts.");
        return false;
      }
      setPhase("frozen");
      applySurface();
      if (generation !== lockGenerationRef.current) return false;
      return true;
    })();
    lockPromiseRef.current = run;
    try {
      return await run;
    } finally {
      if (lockPromiseRef.current === run) lockPromiseRef.current = null;
    }
  }, [applySurface, hasUnsavedChanges, setPhase]);

  lockEditorRef.current = lockEditor;

  useEffect(() => {
    registerSessionPrepare(() => lockEditorRef.current());
    const onCancel = () => unlockEditor();
    window.addEventListener(SESSION_CANCEL_EVENT, onCancel);
    return () => {
      registerSessionPrepare(null);
      window.removeEventListener(SESSION_CANCEL_EVENT, onCancel);
    };
  }, [unlockEditor]);

  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("beforeunload", onLeave);
    };
  }, []);

  const statusLabel = useMemo(() => {
    if (saveState === "saving") return "Saving…";
    if (saveState === "saved") return "Saved";
    if (saveState === "error") return "Save failed";
    if (saveState === "conflict") return "Conflict";
    return "Unsaved";
  }, [saveState]);

  const sessionBusy = phase !== "open";

  const leaveToDocuments = useCallback(() => {
    if (sessionBusy) return;
    if (!dirtyRef.current && saveStateRef.current !== "saving") {
      router.push("/");
      return;
    }
    setSaveError("Save your changes before leaving.");
  }, [router, sessionBusy]);

  async function deleteCurrentDocument() {
    if (!document || document.role !== "owner" || sessionBusy) return;
    const warning = dirtyRef.current
      ? `Delete "${titleRef.current.trim() || document.title}"? Unsaved edits will be lost. This cannot be undone.`
      : `Delete "${document.title}"? This cannot be undone.`;
    if (!window.confirm(warning)) return;
    try {
      await api<{ deleted: boolean }>(`/api/documents/${document.id}`, { method: "DELETE" });
      dirtyRef.current = false;
      router.push("/");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not delete this document.");
    }
  }

  function restoreVersion(version: VersionDetail) {
    if (!editor || !canEdit) return;
    if (
      dirtyRef.current &&
      !window.confirm(`Replace your unsaved edits with revision ${version.revision}?`)
    ) {
      return;
    }
    replaceEditorContent(editor, version.content);
    htmlRef.current = version.content;
    titleRef.current = version.title;
    setTitle(version.title);
    dirtyRef.current = true;
    if (saveStateRef.current !== "conflict") {
      saveStateRef.current = "idle";
      setSaveState("idle");
    }
    setSaveError(null);
    setNotice(
      `Loaded revision ${version.revision} saved by ${version.savedBy.name}. Click Save to keep it.`,
    );
  }

  function exportMarkdown() {
    if (!editor || !document) return;
    const markdown = documentToMarkdown(editor.getJSON());
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = window.document.createElement("a");
    link.href = url;
    link.download = exportFileName(titleRef.current || document.title, "md");
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    if (!document) return;
    const previousTitle = window.document.title;
    window.document.title = exportBaseName(titleRef.current || document.title);
    window.print();
    window.document.title = previousTitle;
  }

  if (loadError) {
    return (
      <main className="page">
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <p className="banner banner-error">{loadError}</p>
            <AccountSwitcher
              user={user}
              demoUsers={demoUsers}
              onLeaveFailed={unlockEditor}
            />
          </div>
          <Link href="/">Back to documents</Link>
        </section>
      </main>
    );
  }

  if (!document || !editor) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <button type="button" className="btn" onClick={() => router.push("/")}>
            Back to documents
          </button>
        </header>
        <main className="page">
          <p className="muted">Opening document…</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="row">
          <button
            type="button"
            className="btn"
            disabled={sessionBusy}
            onClick={leaveToDocuments}
          >
            Back to documents
          </button>
          <div className="brand">
            <Link
              href="/"
              onClick={(event) => {
                event.preventDefault();
                leaveToDocuments();
              }}
            >
              <strong>Ajaia Docs</strong>
            </Link>
            <span>
              {document.role === "owner" ? "You own this document" : `Shared by ${document.owner.name}`}
            </span>
          </div>
        </div>
        <AccountSwitcher
          user={user}
          demoUsers={demoUsers}
          disabled={sessionBusy}
          onBeforeLeave={lockEditor}
          onLeaveFailed={unlockEditor}
        />
      </header>
      <main className="editor-page">
        <div className="doc-heading">
          <div className="title-field">
            <label htmlFor="document-title">Document title</label>
            <input
              id="document-title"
              className="title-input"
              value={title}
              disabled={!canEdit}
              onChange={(event) => {
                titleRef.current = event.target.value;
                setTitle(event.target.value);
                dirtyRef.current = true;
                if (saveStateRef.current !== "conflict") {
                  saveStateRef.current = "idle";
                  setSaveState("idle");
                }
              }}
            />
            <p className="muted title-hint">
              {canEdit
                ? "Edit the title, then click Save to rename this document."
                : "You can read this title. Only the owner or an editor can rename it."}
            </p>
          </div>
          <div className="row">
            <span
              className={
                saveState === "error" || saveState === "conflict"
                  ? "status-error"
                  : saveState === "saving"
                    ? "status-saving"
                    : saveState === "saved"
                      ? "status-saved"
                      : "status-unsaved"
              }
            >
              {statusLabel}
            </span>
            {canEdit ? (
              <button
                className="btn btn-primary"
                disabled={saveState === "saving"}
                onClick={() => void save()}
              >
                Save
              </button>
            ) : null}
            {document.role === "owner" ? (
              <button
                className="btn"
                disabled={sessionBusy}
                onClick={() => setShareOpen(true)}
              >
                Share
              </button>
            ) : null}
            {document.role === "owner" ? (
              <button
                type="button"
                className="btn btn-danger"
                disabled={sessionBusy}
                onClick={() => void deleteCurrentDocument()}
              >
                Delete
              </button>
            ) : null}
            <button type="button" className="btn" onClick={exportMarkdown}>
              Export Markdown
            </button>
            <button type="button" className="btn" onClick={exportPdf}>
              Export PDF
            </button>
          </div>
        </div>
        <h1 className="print-title">{title}</h1>
        <div className="presence-bar" aria-live="polite">
          {presence && presence.others.length > 0 ? (
            <>
              <span className="muted">Also viewing now:</span>
              {presence.others.map((other) => (
                <span key={other.id} className="presence-pill" title={other.email}>
                  {other.name}
                </span>
              ))}
            </>
          ) : (
            <span className="muted">No one else has this document open.</span>
          )}
        </div>
        {presence && presence.revision > document.revision ? (
          <div className="banner banner-warn">
            Someone saved a newer version of this document.{" "}
            <button
              className="btn"
              onClick={() => {
                if (
                  !dirtyRef.current ||
                  window.confirm("Reload the latest version? Your unsaved edits will be lost.")
                ) {
                  reload();
                }
              }}
            >
              Reload
            </button>
          </div>
        ) : null}
        {notice ? <div className="banner banner-warn">{notice}</div> : null}
        {saveError ? (
          <div className={`banner ${saveState === "conflict" ? "banner-warn" : "banner-error"}`}>
            {saveError}{" "}
            {saveState === "error" ? (
              <button className="btn" onClick={() => void save()}>
                Retry
              </button>
            ) : null}
            {saveState === "conflict" ? (
              <button className="btn" onClick={() => reload()}>
                Reload
              </button>
            ) : null}
          </div>
        ) : null}
        <EditorToolbar editor={editor} disabled={!canEdit} />
        <div className="editor-surface">
          <EditorContent editor={editor} />
        </div>
        <DocumentPanels
          documentId={document.id}
          revision={document.revision}
          canRestore={canEdit}
          onRestore={restoreVersion}
        />
      </main>
      {shareOpen && !sessionBusy ? (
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
