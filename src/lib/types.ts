export type PublicUser = { id: string; email: string; name: string };

export type AccessRole = "owner" | "editor" | "viewer";

export type DocumentSummary = {
  id: string;
  title: string;
  owner: PublicUser;
  role: AccessRole;
  updatedAt: string;
  sharedWithCount: number;
};

export type DocumentDetail = DocumentSummary & {
  content: string;
  revision: number;
  shares: Array<{ user: PublicUser; role: "editor" | "viewer" }>;
};

export type DocumentLists = {
  owned: DocumentSummary[];
  shared: DocumentSummary[];
};

export type ShareRole = "editor" | "viewer";

export type VersionSummary = {
  id: number;
  revision: number;
  title: string;
  savedBy: PublicUser;
  createdAt: string;
};

export type VersionDetail = VersionSummary & { content: string };

export type DocumentComment = {
  id: string;
  author: PublicUser;
  body: string;
  createdAt: string;
  canDelete: boolean;
};

export type PresenceState = {
  others: PublicUser[];
  revision: number;
};
