"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AccountSwitcher } from "@/components/AccountSwitcher";
import {
  api,
  ApiError,
  type DocumentSummary,
  type PublicUser,
} from "@/lib/client";

function formatTime(value: string): string {
  return new Date(value).toLocaleString();
}

export function Dashboard({
  user,
  demoUsers,
  onUserChange,
}: {
  user: PublicUser;
  demoUsers: PublicUser[];
  onUserChange: (user: PublicUser) => void;
}) {
  const [owned, setOwned] = useState<DocumentSummary[]>([]);
  const [shared, setShared] = useState<DocumentSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    const lists = await api<{ owned: DocumentSummary[]; shared: DocumentSummary[] }>(
      "/api/documents",
    );
    setOwned(lists.owned);
    setShared(lists.shared);
  }

  useEffect(() => {
    refresh().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not load documents.");
    });
  }, [user.id]);

  async function createDocument() {
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ document: { id: string } }>("/api/documents", {
        method: "POST",
        body: JSON.stringify({}),
      });
      window.location.href = `/docs/${result.document.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a document.");
      setBusy(false);
    }
  }

  async function importFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("file", file);
      const result = await api<{ document: { id: string } }>("/api/documents/import", {
        method: "POST",
        body: form,
      });
      window.location.href = `/docs/${result.document.id}`;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not import that file.");
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <strong>Ajaia Docs</strong>
          <span>Shared drafts for a small team</span>
        </div>
        <AccountSwitcher user={user} demoUsers={demoUsers} onSwitched={onUserChange} />
      </header>
      <main className="page">
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <h1 style={{ margin: 0 }}>Documents</h1>
              <p className="muted">
                Import accepts UTF-8 <code>.txt</code> files up to 256 KiB.{" "}
                <a href="/samples/meeting-notes.txt">Download a sample</a>.
              </p>
            </div>
            <div className="row">
              <button className="btn btn-primary" disabled={busy} onClick={createDocument}>
                New document
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
              >
                Import .txt
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,text/plain"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importFile(file);
                  event.target.value = "";
                }}
              />
            </div>
          </div>
          {error ? <p className="banner banner-error">{error}</p> : null}

          <h2>My documents</h2>
          <div className="doc-list">
            {owned.length === 0 ? <p className="muted">No documents yet.</p> : null}
            {owned.map((doc) => (
              <Link key={doc.id} className="doc-item" href={`/docs/${doc.id}`}>
                <div>
                  <strong>{doc.title}</strong>
                  <div className="muted">Updated {formatTime(doc.updatedAt)}</div>
                </div>
                <span className="badge">Owned</span>
              </Link>
            ))}
          </div>

          <h2>Shared with me</h2>
          <div className="doc-list">
            {shared.length === 0 ? (
              <p className="muted">Nothing has been shared with you yet.</p>
            ) : null}
            {shared.map((doc) => (
              <Link key={doc.id} className="doc-item" href={`/docs/${doc.id}`}>
                <div>
                  <strong>{doc.title}</strong>
                  <div className="muted">
                    Owner {doc.owner.name} · Updated {formatTime(doc.updatedAt)}
                  </div>
                </div>
                <span className="badge">Shared · {doc.role}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
