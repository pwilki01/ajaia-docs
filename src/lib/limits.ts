export const MAX_TITLE_LENGTH = 120;
export const MAX_CONTENT_LENGTH = 200_000;
export const MAX_IMPORT_BYTES = 256 * 1024;
export const MAX_DOCUMENTS_PER_USER = 100;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_COOKIE = "ajaia_session";
export const DEMO_EMAILS = [
  "alice@ajaia.demo",
  "bob@ajaia.demo",
  "carol@ajaia.demo",
] as const;
