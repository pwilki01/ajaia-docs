import type { AccessRole } from "./types";

export type EditorPhase = "open" | "flushing" | "frozen";

export function roleCanEdit(role: AccessRole | undefined): boolean {
  return role === "owner" || role === "editor";
}

export function surfaceEditable(
  role: AccessRole | undefined,
  phase: EditorPhase,
): boolean {
  return roleCanEdit(role) && phase === "open";
}

export function saveAllowed(roleAllowsEdit: boolean, phase: EditorPhase): boolean {
  return roleAllowsEdit && phase !== "frozen";
}
