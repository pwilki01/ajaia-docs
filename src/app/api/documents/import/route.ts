import { assertSameOrigin, requireUser } from "@/lib/auth";
import { createDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { jsonError, jsonOk } from "@/lib/http";
import { importUploadedFile } from "@/lib/importer";
import { MAX_PDF_BYTES } from "@/lib/limits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_IMPORT_REQUEST_BYTES = MAX_PDF_BYTES + 32_768;

async function readBoundedBody(request: Request): Promise<Uint8Array> {
  if (!request.body) {
    throw new AppError("Choose a .txt, .md, or .pdf file to import.", 400, "invalid");
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_IMPORT_REQUEST_BYTES) {
      await reader.cancel();
      throw new AppError("That file is too large to import.", 400, "file_too_large");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const contentLength = Number(request.headers.get("content-length") ?? "");
    if (Number.isFinite(contentLength) && contentLength > MAX_IMPORT_REQUEST_BYTES) {
      throw new AppError("That file is too large to import.", 400, "file_too_large");
    }

    const body = await readBoundedBody(request);
    const form = await new Response(Buffer.from(body), {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    })
      .formData()
      .catch(() => {
        throw new AppError("Choose a .txt, .md, or .pdf file to import.", 400, "invalid");
      });
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new AppError("Choose a .txt, .md, or .pdf file to import.", 400, "invalid");
    }
    if (file.size > MAX_PDF_BYTES) {
      throw new AppError("That file is too large to import.", 400, "file_too_large");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const imported = await importUploadedFile(file.name, bytes);
    const document = createDocument(user.id, imported);
    return jsonOk({ document }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
