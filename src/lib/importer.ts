import { AppError } from "./errors";
import { MAX_IMPORT_BYTES, MAX_TITLE_LENGTH } from "./limits";
import { plainTextToHtml, sanitizeDocumentHtml } from "./sanitize";

export type ImportedDocument = {
  title: string;
  content: string;
};

function titleFromFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "Imported document";
  const withoutExt = base.replace(/\.txt$/i, "").trim();
  const title = withoutExt || "Imported document";
  return title.slice(0, MAX_TITLE_LENGTH);
}

export function importTextFile(filename: string, bytes: Uint8Array): ImportedDocument {
  if (!filename.toLowerCase().endsWith(".txt")) {
    throw new AppError(
      "Only .txt files can be imported. Upload a UTF-8 text file up to 256 KiB.",
      400,
      "unsupported_type",
    );
  }
  if (bytes.byteLength === 0) {
    throw new AppError("The file is empty.", 400, "empty_file");
  }
  if (bytes.byteLength > MAX_IMPORT_BYTES) {
    throw new AppError("Text files must be 256 KiB or smaller.", 400, "file_too_large");
  }
  if (bytes.includes(0)) {
    throw new AppError("The file looks like binary data, not text.", 400, "invalid_text");
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new AppError("The file is not valid UTF-8 text.", 400, "invalid_text");
  }

  if (!text.trim()) {
    throw new AppError("The file is empty.", 400, "empty_file");
  }

  return {
    title: titleFromFilename(filename),
    content: sanitizeDocumentHtml(plainTextToHtml(text)),
  };
}
