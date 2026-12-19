"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
}: {
  user: PublicUser;
  demoUsers: PublicUser[];
}) {
  const [owned, setOwned] = useState<DocumentSummary[]>([]);
  const [shared, setShared] = useState<DocumentSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    setOwned([]);
    setShared([]);
    setError(null);
    api<{ owned: DocumentSummary[]; shared: DocumentSummary[] }>("/api/documents")
      .then((lists) => {
        if (cancelled) return;
        setOwned(lists.owned);
        setShared(lists.shared);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load documents.");
      });
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  async function createDocument() {
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ document: { id: string } }>("/api/documents", {
        method: "POST",
        body: JSON.stringify({}),
      });
      router.push(`/docs/${result.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a document.");
      setBusy(false);
    }
  }

  async function deleteDocument(doc: DocumentSummary) {
    const confirmed = window.confirm(`Delete "${doc.title}"? This cannot be undone.`);
    if (!confirmed) return;
    setBusy(true);
    setError(null);
    try {
      await api<{ deleted: boolean }>(`/api/documents/${doc.id}`, { method: "DELETE" });
      setOwned((current) => current.filter((item) => item.id !== doc.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete that document.");
    } finally {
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
      router.push(`/docs/${result.document.id}`);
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
        <AccountSwitcher user={user} demoUsers={demoUsers} />
      </header>
      <main className="page">
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <h1 style={{ margin: 0 }}>Documents</h1>
              <p className="muted">
                Import accepts <code>.txt</code>, <code>.md</code>, and <code>.pdf</code>.
                Text and Markdown can be up to 256 KiB. PDF files can be up to 2 MiB.{" "}
                <a href="/samples/meeting-notes.txt">Download a text sample</a>
                {" · "}
                <a href="/samples/meeting-notes.md">Download a Markdown sample</a>.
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
                Import file
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.md,.markdown,.pdf,text/plain,text/markdown,application/pdf"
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
              <div key={doc.id} className="doc-item">
                <Link className="doc-link" href={`/docs/${doc.id}`}>
                  <strong>{doc.title}</strong>
                  <div className="muted">Updated {formatTime(doc.updatedAt)}</div>
                </Link>
                <div className="row">
                  <span className="badge">Owned</span>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() => void deleteDocument(doc)}
                  >
                    Delete
                  </button>
                </div>
              </div>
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
