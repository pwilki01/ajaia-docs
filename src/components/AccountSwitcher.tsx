"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  cancelSessionChange,
  changeSession,
  SESSION_CANCEL_EVENT,
  SESSION_PREPARE_EVENT,
} from "@/components/SessionSync";
import { api, type PublicUser } from "@/lib/client";

export function AccountSwitcher({
  user,
  demoUsers,
  disabled = false,
  onBeforeLeave,
  onLeaveFailed,
}: {
  user: PublicUser;
  demoUsers: PublicUser[];
  disabled?: boolean;
  onBeforeLeave?: () => Promise<boolean>;
  onLeaveFailed?: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [peerPreparing, setPeerPreparing] = useState(false);

  useEffect(() => {
    const onPrepare = () => setPeerPreparing(true);
    const onCancel = () => setPeerPreparing(false);
    window.addEventListener(SESSION_PREPARE_EVENT, onPrepare);
    window.addEventListener(SESSION_CANCEL_EVENT, onCancel);
    return () => {
      window.removeEventListener(SESSION_PREPARE_EVENT, onPrepare);
      window.removeEventListener(SESSION_CANCEL_EVENT, onCancel);
    };
  }, []);

  async function canLeave(): Promise<boolean> {
    if (!onBeforeLeave) return true;
    return onBeforeLeave();
  }

  async function switchTo(email: string) {
    if (busy || disabled || peerPreparing || email === user.email) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await canLeave())) {
        setError("Save your changes before switching accounts.");
        return;
      }
      await changeSession(async () => {
        await api<{ user: PublicUser }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
      });
      router.refresh();
    } catch (err) {
      cancelSessionChange();
      onLeaveFailed?.();
      setError(err instanceof Error ? err.message : "Could not switch accounts.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (busy || disabled || peerPreparing) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await canLeave())) {
        setError("Save your changes before signing out.");
        return;
      }
      await changeSession(async () => {
        await api("/api/auth/logout", { method: "POST" });
      });
      window.location.href = "/";
    } catch (err) {
      cancelSessionChange();
      onLeaveFailed?.();
      setError(err instanceof Error ? err.message : "Could not sign out.");
      setBusy(false);
    }
  }

  return (
    <div className="row">
      <label className="muted" htmlFor="account-switcher">
        Signed in as
      </label>
      <select
        id="account-switcher"
        className="field"
        style={{ width: "auto" }}
        value={user.email}
        disabled={busy || disabled || peerPreparing}
        onChange={(event) => switchTo(event.target.value)}
      >
        {demoUsers.map((demo) => (
          <option key={demo.id} value={demo.email}>
            {demo.name}
          </option>
        ))}
      </select>
      <button className="btn" disabled={busy || disabled || peerPreparing} onClick={signOut}>
        Sign out
      </button>
      {error ? <span className="status-error">{error}</span> : null}
    </div>
  );
}
