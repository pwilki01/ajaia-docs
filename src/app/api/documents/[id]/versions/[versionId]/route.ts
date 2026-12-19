import { requireUser } from "@/lib/auth";
import { getVersion } from "@/lib/collaboration";
import { AppError } from "@/lib/errors";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string; versionId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id, versionId } = await context.params;
    const parsed = Number(versionId);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new AppError("Version not found.", 404, "not_found");
    }
    return jsonOk({ version: getVersion(id, parsed, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}
