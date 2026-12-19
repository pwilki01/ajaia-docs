"use client";

import { use, useEffect, useState } from "react";
import { EditorWorkspace } from "@/components/EditorWorkspace";
import { LoginScreen } from "@/components/LoginScreen";
import { api, type PublicUser } from "@/lib/client";

export default function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [demoUsers, setDemoUsers] = useState<PublicUser[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api<{ user: PublicUser | null; demoUsers: PublicUser[] }>("/api/auth/me")
      .then((result) => {
        setUser(result.user);
        setDemoUsers(result.demoUsers);
      })
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <main className="page">
        <p className="muted">Loading…</p>
      </main>
    );
  }

  if (!user) {
    return <LoginScreen demoUsers={demoUsers} onSignedIn={setUser} />;
  }

  return (
    <EditorWorkspace
      documentId={id}
      user={user}
      demoUsers={demoUsers}
      onUserChange={setUser}
    />
  );
}
