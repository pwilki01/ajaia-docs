export type {
  DocumentComment,
  DocumentDetail,
  DocumentSummary,
  PresenceState,
  PublicUser,
  ShareRole,
  VersionDetail,
  VersionSummary,
} from "@/lib/types";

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
  let data: { error?: string; code?: string } & T;
  try {
    data = (await response.json()) as { error?: string; code?: string } & T;
  } catch {
    throw new ApiError(
      response.ok ? "The server returned an unreadable response." : "Request failed.",
      response.ok ? 502 : response.status,
    );
  }
  if (!response.ok) {
    throw new ApiError(data.error || "Request failed.", response.status, data.code);
  }
  return data;
}
