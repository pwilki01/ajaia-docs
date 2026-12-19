"use client";

import { useState } from "react";
import { api, type DocumentDetail, type PublicUser } from "@/lib/client";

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
  const [error, setError] = useState<string | null>(null);
  const teammates = demoUsers.filter((user) => user.id !== currentUser.id);

  async function share(targetEmail: string) {
    setError(null);
    try {
      const result = await api<{ document: DocumentDetail }>(
        `/api/documents/${document.id}/share`,
        { method: "POST", body: JSON.stringify({ email: targetEmail }) },
      );
      onUpdated(result.document);
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share.");
    }
  }

  async function revoke(userId: string) {
    setError(null);
    try {
      const result = await api<{ document: DocumentDetail }>(
        `/api/documents/${document.id}/share?userId=${encodeURIComponent(userId)}`,
        { method: "DELETE" },
      );
      onUpdated(result.document);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not revoke access.");
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>Share “{document.title}”</h2>
        <p className="muted">Owners can grant a demo teammate edit access.</p>
        <div className="row">
          {teammates.map((user) => (
            <button key={user.id} className="btn" onClick={() => share(user.email)}>
              {user.name}
            </button>
          ))}
        </div>
        <form
          className="row"
          style={{ marginTop: "0.8rem" }}
          onSubmit={(event) => {
            event.preventDefault();
            void share(email);
          }}
        >
          <input
            className="field"
            placeholder="bob@ajaia.demo"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            Share
          </button>
        </form>
        <h3>People with access</h3>
        <p>
          {document.owner.name} · owner
        </p>
        {document.shares.map((shareRow) => (
          <div key={shareRow.user.id} className="row" style={{ justifyContent: "space-between" }}>
            <span>
              {shareRow.user.name} · {shareRow.role}
            </span>
            <button className="btn btn-danger" onClick={() => revoke(shareRow.user.id)}>
              Revoke
            </button>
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
