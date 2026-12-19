"use client";

import { useEffect, useState } from "react";
import { api, type PresenceState } from "@/lib/client";

const HEARTBEAT_MS = 10_000;

export function usePresence(documentId: string, userId: string, enabled: boolean) {
  const [presence, setPresence] = useState<PresenceState | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const beat = () => {
      api<{ presence: PresenceState }>(`/api/documents/${documentId}/presence`, {
        method: "POST",
      })
        .then((result) => {
          if (active) setPresence(result.presence);
        })
        .catch(() => {});
    };
    beat();
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
      setPresence(null);
      void fetch(`/api/documents/${documentId}/presence`, {
        method: "DELETE",
        keepalive: true,
      }).catch(() => {});
    };
  }, [documentId, userId, enabled]);

  return presence;
}
