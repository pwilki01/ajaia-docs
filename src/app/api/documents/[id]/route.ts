import { assertSameOrigin, requireUser } from "@/lib/auth";
import { deleteDocument, getDocument, updateDocument } from "@/lib/documents";
import { jsonError, jsonOk, readJson } from "@/lib/http";
import { updateDocumentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    return jsonOk({ document: getDocument(id, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const body = updateDocumentSchema.parse(await readJson(request));
    const document = updateDocument(id, user.id, body);
    return jsonOk({ document });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    deleteDocument(id, user.id);
    return jsonOk({ deleted: true });
  } catch (error) {
    return jsonError(error);
  }
}
