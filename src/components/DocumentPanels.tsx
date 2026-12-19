"use client";

import { useEffect, useState } from "react";
import {
  api,
  type DocumentComment,
  type VersionDetail,
  type VersionSummary,
} from "@/lib/client";
import { MAX_COMMENT_LENGTH } from "@/lib/limits";

type PanelTab = "comments" | "history";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString();
}

function CommentsPanel({ documentId }: { documentId: string }) {
  const [comments, setComments] = useState<DocumentComment[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ comments: DocumentComment[] }>(`/api/documents/${documentId}/comments`)
      .then((result) => {
        if (active) setComments(result.comments);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load comments.");
      });
    return () => {
      active = false;
    };
  }, [documentId]);

  async function post() {
    if (busy || !draft.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ comments: DocumentComment[] }>(
        `/api/documents/${documentId}/comments`,
        { method: "POST", body: JSON.stringify({ body: draft }) },
      );
      setComments(result.comments);
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post the comment.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(commentId: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ comments: DocumentComment[] }>(
        `/api/documents/${documentId}/comments?commentId=${encodeURIComponent(commentId)}`,
        { method: "DELETE" },
      );
      setComments(result.comments);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the comment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {comments.length === 0 ? <p className="muted">No comments yet.</p> : null}
      <ul className="panel-list">
        {comments.map((comment) => (
          <li key={comment.id} className="panel-item">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{comment.author.name}</strong>
              <span className="muted">{formatTime(comment.createdAt)}</span>
            </div>
            <p className="comment-body">{comment.body}</p>
            {comment.canDelete ? (
              <button className="btn" disabled={busy} onClick={() => void remove(comment.id)}>
                Delete comment
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      <form
        className="comment-form"
        onSubmit={(event) => {
          event.preventDefault();
          void post();
        }}
      >
        <label htmlFor="new-comment" className="muted">
          Add a comment
        </label>
        <textarea
          id="new-comment"
          className="field"
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={busy || !draft.trim()}>
          Post comment
        </button>
      </form>
      {error ? <p className="banner banner-error">{error}</p> : null}
    </div>
  );
}

function HistoryPanel({
  documentId,
  revision,
  canRestore,
  onRestore,
}: {
  documentId: string;
  revision: number;
  canRestore: boolean;
  onRestore: (version: VersionDetail) => void;
}) {
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ versions: VersionSummary[] }>(`/api/documents/${documentId}/versions`)
      .then((result) => {
        if (active) setVersions(result.versions);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load history.");
      });
    return () => {
      active = false;
    };
  }, [documentId, revision]);

  async function restore(versionId: number) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ version: VersionDetail }>(
        `/api/documents/${documentId}/versions/${versionId}`,
      );
      onRestore(result.version);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open that version.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="muted">
        Every save keeps a version (the latest 30).
        {canRestore ? " Restoring loads it into the editor; click Save to keep it." : null}
      </p>
      {versions.length === 0 ? <p className="muted">No saved versions yet.</p> : null}
      <ul className="panel-list">
        {versions.map((version) => (
          <li key={version.id} className="panel-item row" style={{ justifyContent: "space-between" }}>
            <span>
              <strong>Revision {version.revision}</strong>
              {version.revision === revision ? " · current" : null}
              <br />
              <span className="muted">
                {version.title} · {version.savedBy.name} · {formatTime(version.createdAt)}
              </span>
            </span>
            {canRestore && version.revision !== revision ? (
              <button className="btn" disabled={busy} onClick={() => void restore(version.id)}>
                Restore
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {error ? <p className="banner banner-error">{error}</p> : null}
    </div>
  );
}

export function DocumentPanels({
  documentId,
  revision,
  canRestore,
  onRestore,
}: {
  documentId: string;
  revision: number;
  canRestore: boolean;
  onRestore: (version: VersionDetail) => void;
}) {
  const [tab, setTab] = useState<PanelTab>("comments");

  return (
    <section className="doc-panels" aria-label="Comments and history">
      <div className="row" role="tablist">
        <button
          role="tab"
          aria-selected={tab === "comments"}
          className={tab === "comments" ? "btn btn-primary" : "btn"}
          onClick={() => setTab("comments")}
        >
          Comments
        </button>
        <button
          role="tab"
          aria-selected={tab === "history"}
          className={tab === "history" ? "btn btn-primary" : "btn"}
          onClick={() => setTab("history")}
        >
          Version history
        </button>
      </div>
      {tab === "comments" ? (
        <CommentsPanel documentId={documentId} />
      ) : (
        <HistoryPanel
          documentId={documentId}
          revision={revision}
          canRestore={canRestore}
          onRestore={onRestore}
        />
      )}
    </section>
  );
}
