import { requireUser, assertSameOrigin } from "@/lib/auth";
import { createDocument, listDocuments } from "@/lib/documents";
import { jsonError, jsonOk, readOptionalJson } from "@/lib/http";
import { createDocumentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    return jsonOk(listDocuments(user.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const body = createDocumentSchema.parse((await readOptionalJson(request)) ?? {});
    const document = createDocument(user.id, { title: body.title });
    return jsonOk({ document }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
