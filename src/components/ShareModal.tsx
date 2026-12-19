"use client";

import { useRef, useState } from "react";
import { api, type DocumentDetail, type PublicUser, type ShareRole } from "@/lib/client";

export function ShareModal({
  document,
  demoUsers,
  currentUser,
  onClose,
  onUpdated,
}: {
  document: DocumentDetail;
  demoUsers: PublicUser[];
  currentUser: PublicUser;
  onClose: () => void;
  onUpdated: (document: DocumentDetail) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const teammates = demoUsers.filter((user) => user.id !== currentUser.id);

  async function refreshDocument(): Promise<DocumentDetail | null> {
    try {
      const latest = await api<{ document: DocumentDetail }>(`/api/documents/${document.id}`);
      onUpdated(latest.document);
      return latest.document;
    } catch {
      return null;
    }
  }

  async function share(targetEmail: string, targetRole: ShareRole) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ document: DocumentDetail }>(
        `/api/documents/${document.id}/share`,
        { method: "POST", body: JSON.stringify({ email: targetEmail, role: targetRole }) },
      );
      onUpdated(result.document);
      setEmail("");
    } catch (err) {
      const latest = await refreshDocument();
      const shared = latest?.shares.some(
        (shareRow) =>
          shareRow.user.email === targetEmail.trim().toLowerCase() && shareRow.role === targetRole,
      );
      if (shared) setEmail("");
      else setError(err instanceof Error ? err.message : "Could not share.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function revoke(userId: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ document: DocumentDetail }>(
        `/api/documents/${document.id}/share?userId=${encodeURIComponent(userId)}`,
        { method: "DELETE" },
      );
      onUpdated(result.document);
    } catch (err) {
      const latest = await refreshDocument();
      const stillShared = latest?.shares.some((shareRow) => shareRow.user.id === userId) ?? true;
      if (stillShared) {
        setError(err instanceof Error ? err.message : "Could not revoke access.");
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>Share “{document.title}”</h2>
        <p className="muted">
          Editors can change and save the document. Viewers can read, export, and comment.
        </p>
        <div className="row">
          <label htmlFor="share-role">Access</label>
          <select
            id="share-role"
            className="field"
            style={{ width: "auto" }}
            value={role}
            disabled={busy}
            onChange={(event) => setRole(event.target.value as ShareRole)}
          >
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
        <div className="row" style={{ marginTop: "0.6rem" }}>
          {teammates.map((user) => (
            <button
              key={user.id}
              className="btn"
              disabled={busy}
              onClick={() => share(user.email, role)}
            >
              {user.name}
            </button>
          ))}
        </div>
        <form
          className="row"
          style={{ marginTop: "0.8rem" }}
          onSubmit={(event) => {
            event.preventDefault();
            void share(email, role);
          }}
        >
          <input
            className="field"
            placeholder="bob@ajaia.demo"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Share
          </button>
        </form>
        <h3>People with access</h3>
        <p>
          {document.owner.name} · owner
        </p>
        {document.shares.map((shareRow) => (
          <div key={shareRow.user.id} className="row" style={{ justifyContent: "space-between" }}>
            <span>{shareRow.user.name}</span>
            <div className="row">
              <select
                className="field"
                style={{ width: "auto" }}
                aria-label={`Access for ${shareRow.user.name}`}
                value={shareRow.role}
                disabled={busy}
                onChange={(event) =>
                  void share(shareRow.user.email, event.target.value as ShareRole)
                }
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                className="btn btn-danger"
                disabled={busy}
                onClick={() => revoke(shareRow.user.id)}
              >
                Revoke
              </button>
            </div>
          </div>
        ))}
        {error ? <p className="banner banner-error">{error}</p> : null}
        <button className="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
