"use client";

import { api, type PublicUser } from "@/lib/client";

export function AccountSwitcher({
  user,
  demoUsers,
  onSwitched,
}: {
  user: PublicUser;
  demoUsers: PublicUser[];
  onSwitched: (user: PublicUser) => void;
}) {
  async function switchTo(email: string) {
    const result = await api<{ user: PublicUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    onSwitched(result.user);
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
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
        onChange={(event) => switchTo(event.target.value)}
      >
        {demoUsers.map((demo) => (
          <option key={demo.id} value={demo.email}>
            {demo.name}
          </option>
        ))}
      </select>
      <button className="btn" onClick={signOut}>
        Sign out
      </button>
    </div>
  );
}
