export type LocalDraft = {
  title: string;
  content: string;
  revision: number;
};

export function draftStorageKey(userId: string, documentId: string): string {
  return `ajaia-draft:${userId}:${documentId}`;
}

export function shouldRestoreDraft(
  server: { title: string; content: string; revision: number },
  draft: LocalDraft | null,
): draft is LocalDraft {
  if (!draft) return false;
  if (draft.revision !== server.revision) return false;
  return draft.title !== server.title || draft.content !== server.content;
}

export function readLocalDraft(userId: string, documentId: string): LocalDraft | null {
  if (typeof sessionStorage === "undefined") return null;
  const raw = sessionStorage.getItem(draftStorageKey(userId, documentId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as LocalDraft;
    if (
      typeof parsed.title !== "string" ||
      typeof parsed.content !== "string" ||
      typeof parsed.revision !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeLocalDraft(
  userId: string,
  documentId: string,
  draft: LocalDraft,
): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(draftStorageKey(userId, documentId), JSON.stringify(draft));
}

export function clearLocalDraft(userId: string, documentId: string): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(draftStorageKey(userId, documentId));
}
