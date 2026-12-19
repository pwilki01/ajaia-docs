import { assertSameOrigin, requireUser } from "@/lib/auth";
import { createDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { jsonError, jsonOk } from "@/lib/http";
import { importTextFile } from "@/lib/importer";
import { MAX_IMPORT_BYTES } from "@/lib/limits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAX_IMPORT_BYTES + 16_384) {
      throw new AppError("Text files must be 256 KiB or smaller.", 400, "file_too_large");
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new AppError("Choose a .txt file to import.", 400, "invalid");
    }
    if (file.size > MAX_IMPORT_BYTES) {
      throw new AppError("Text files must be 256 KiB or smaller.", 400, "file_too_large");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const imported = importTextFile(file.name, bytes);
    const document = createDocument(user.id, imported);
    return jsonOk({ document }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
