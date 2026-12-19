import { requireUser } from "@/lib/auth";
import { listVersions } from "@/lib/collaboration";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    return jsonOk({ versions: listVersions(id, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}
