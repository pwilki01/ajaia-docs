export type PublicUser = { id: string; email: string; name: string };

export type DocumentSummary = {
  id: string;
  title: string;
  owner: PublicUser;
  role: "owner" | "editor" | "viewer";
  updatedAt: string;
  sharedWithCount: number;
};

export type DocumentDetail = DocumentSummary & {
  content: string;
  revision: number;
  shares: Array<{ user: PublicUser; role: "editor" | "viewer" }>;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  } & T;
  if (!response.ok) {
    throw new ApiError(data.error || "Request failed.", response.status, data.code);
  }
  return data;
}
