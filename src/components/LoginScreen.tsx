"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelSessionChange, changeSession } from "@/components/SessionSync";
import { api, type PublicUser } from "@/lib/client";

export function LoginScreen({ demoUsers }: { demoUsers: PublicUser[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function signIn(email: string) {
    setPending(email);
    setError(null);
    try {
      await changeSession(async () => {
        await api<{ user: PublicUser }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
      });
      router.refresh();
    } catch (err) {
      cancelSessionChange();
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="page">
      <section className="card">
        <p className="muted">Ajaia product exercise</p>
        <h1>Ajaia Docs</h1>
        <p>
          A small collaborative editor for creating, formatting, importing, and
          sharing documents. Sign-in is mocked with seeded demo accounts so
          reviewers can switch people without a password.
        </p>
        <div className="row" style={{ marginTop: "1rem" }}>
          {demoUsers.map((user) => (
            <button
              key={user.id}
              className="btn btn-primary"
              disabled={pending !== null}
              onClick={() => signIn(user.email)}
            >
              {pending === user.email ? "Signing in…" : `Continue as ${user.name}`}
            </button>
          ))}
        </div>
        {error ? <p className="banner banner-error">{error}</p> : null}
      </section>
    </main>
  );
}
