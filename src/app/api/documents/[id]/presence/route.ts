import { assertSameOrigin, requireUser } from "@/lib/auth";
import { leavePresence, touchPresence } from "@/lib/collaboration";
import { jsonError, jsonOk } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    return jsonOk({ presence: touchPresence(id, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    leavePresence(id, user.id);
    return jsonOk({ left: true });
  } catch (error) {
    return jsonError(error);
  }
}
