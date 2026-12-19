import { assertSameOrigin, requireUser } from "@/lib/auth";
import { revokeShare, shareDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { jsonError, jsonOk, readJson } from "@/lib/http";
import { shareSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = shareSchema.parse(await readJson(request));
    return jsonOk({ document: shareDocument(id, user.id, body.email, body.role) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const url = new URL(request.url);
    const recipientId = url.searchParams.get("userId")?.trim();
    if (!recipientId) {
      throw new AppError("Choose a person to remove.", 400, "invalid");
    }
    return jsonOk({ document: revokeShare(id, user.id, recipientId) });
  } catch (error) {
    return jsonError(error);
  }
}
