import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { AppError } from "./errors";
import {
  MAX_CONTENT_LENGTH,
  MAX_IMPORT_BYTES,
  MAX_PDF_BYTES,
  MAX_TITLE_LENGTH,
} from "./limits";
import { escapeHtml, plainTextToHtml, sanitizeDocumentHtml } from "./sanitize";

export type ImportedDocument = {
  title: string;
  content: string;
};

function titleFromFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "Imported document";
  const withoutExt = base.replace(/\.(txt|md|markdown|pdf)$/i, "").trim();
  const title = withoutExt || "Imported document";
  return title.slice(0, MAX_TITLE_LENGTH);
}

function decodeUtf8(bytes: Uint8Array): string {
  if (bytes.includes(0)) {
    throw new AppError("The file looks like binary data, not text.", 400, "invalid_text");
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new AppError("The file is not valid UTF-8 text.", 400, "invalid_text");
  }
}

function requireText(text: string): string {
  if (!text.trim()) {
    throw new AppError("The file is empty.", 400, "empty_file");
  }
  return text;
}

function finishImport(filename: string, html: string): ImportedDocument {
  const content = sanitizeDocumentHtml(html) || "<p></p>";
  if (content === "<p></p>" || !content.replace(/<[^>]+>/g, "").trim()) {
    throw new AppError("The file is empty.", 400, "empty_file");
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new AppError("The imported document is too large.", 400, "too_large");
  }
  return { title: titleFromFilename(filename), content };
}

function inlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>");
}

export function markdownToHtml(text: string): string {
  const lines = text.replaceAll("\r\n", "\n").replaceAll("\r", "\n").split("\n");
  const html: string[] = [];
  let list: "ul" | "ol" | null = null;

  const closeList = () => {
    if (!list) return;
    html.push(`</${list}>`);
    list = null;
  };

  for (const line of lines) {
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+\.\s+(.*)$/.exec(line);

    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }
    if (bullet) {
      if (list !== "ul") {
        closeList();
        html.push("<ul>");
        list = "ul";
      }
      html.push(`<li><p>${inlineMarkdown(bullet[1])}</p></li>`);
      continue;
    }
    if (numbered) {
      if (list !== "ol") {
        closeList();
        html.push("<ol>");
        list = "ol";
      }
      html.push(`<li><p>${inlineMarkdown(numbered[1])}</p></li>`);
      continue;
    }

    closeList();
    if (!line.trim()) continue;
    html.push(`<p>${inlineMarkdown(line)}</p>`);
  }

  closeList();
  return html.join("");
}

function importText(filename: string, bytes: Uint8Array): ImportedDocument {
  if (bytes.byteLength > MAX_IMPORT_BYTES) {
    throw new AppError("Text and Markdown files must be 256 KiB or smaller.", 400, "file_too_large");
  }
  return finishImport(filename, plainTextToHtml(requireText(decodeUtf8(bytes))));
}

function importMarkdown(filename: string, bytes: Uint8Array): ImportedDocument {
  if (bytes.byteLength > MAX_IMPORT_BYTES) {
    throw new AppError("Text and Markdown files must be 256 KiB or smaller.", 400, "file_too_large");
  }
  return finishImport(filename, markdownToHtml(requireText(decodeUtf8(bytes))));
}

type PdfRun = {
  text: string;
  bold: boolean;
  italic: boolean;
};

type PdfLine = {
  x: number;
  right: number;
  y: number;
  height: number;
  runs: PdfRun[];
};

function fontEmphasis(font: { name?: string; bold?: boolean; italic?: boolean } | null): {
  bold: boolean;
  italic: boolean;
} {
  const lower = typeof font?.name === "string" ? font.name.toLowerCase() : "";
  return {
    bold: Boolean(font?.bold) || /bold|black|heavy|semibold|demibold/.test(lower),
    italic: Boolean(font?.italic) || /italic|oblique/.test(lower),
  };
}

function lineText(line: PdfLine): string {
  return line.runs.map((run) => run.text).join("").replace(/\s+/g, " ").trim();
}

function renderRuns(runs: PdfRun[], marks: boolean): string {
  return runs
    .map((run) => {
      const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(run.text);
      const lead = match?.[1] ?? "";
      const core = match?.[2] ?? run.text;
      const tail = match?.[3] ?? "";
      let html = escapeHtml(core);
      if (marks && html) {
        if (run.italic) html = `<em>${html}</em>`;
        if (run.bold) html = `<strong>${html}</strong>`;
      }
      return `${lead}${html}${tail}`;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function appendRun(runs: PdfRun[], next: PdfRun) {
  const last = runs.at(-1);
  if (last && last.bold === next.bold && last.italic === next.italic) {
    last.text += next.text;
    return;
  }
  runs.push({ ...next });
}

function bodyHeight(lines: PdfLine[]): number {
  const counts = new Map<number, number>();
  for (const line of lines) {
    const height = Math.round(line.height * 10) / 10;
    if (height <= 0) continue;
    counts.set(height, (counts.get(height) ?? 0) + lineText(line).length);
  }
  let best = 12;
  let bestCount = -1;
  for (const [height, count] of counts) {
    if (count > bestCount) {
      best = height;
      bestCount = count;
    }
  }
  return best;
}

function headingLevel(line: PdfLine, body: number): 1 | 2 | 3 | null {
  const text = lineText(line);
  if (!text) return null;
  if (line.height >= body * 1.45) return 1;
  if (line.height >= body * 1.2) return 2;
  const letters = text.replace(/[^A-Za-z]/g, "");
  const uppercase = letters.replace(/[^A-Z]/g, "");
  if (
    letters.length >= 3 &&
    letters.length <= 40 &&
    text.length <= 48 &&
    uppercase.length / letters.length >= 0.85
  ) {
    return 2;
  }
  if (line.height >= body * 1.08 && text.length <= 80) return 3;
  return null;
}

function listMarker(text: string): { kind: "ul" | "ol"; text: string } | null {
  const bullet = /^[•●▪◦‣∙*-]\s+(.*)$/.exec(text);
  if (bullet?.[1]) return { kind: "ul", text: bullet[1] };
  const numbered = /^\d+[.)]\s+(.*)$/.exec(text);
  if (numbered?.[1]) return { kind: "ol", text: numbered[1] };
  return null;
}

function linesFromItems(
  items: Array<{
    str: string;
    x: number;
    y: number;
    height: number;
    width: number;
    bold: boolean;
    italic: boolean;
  }>,
): PdfLine[] {
  const sorted = [...items].sort((left, right) => right.y - left.y || left.x - right.x);
  const lines: PdfLine[] = [];

  for (const item of sorted) {
    const text = item.str.replace(/\s+/g, " ");
    if (!text.trim() && text !== " ") continue;
    const current = lines.at(-1);
    const sameLine =
      current !== undefined && Math.abs(current.y - item.y) <= Math.max(2, item.height * 0.45);
    if (!sameLine || !current) {
      lines.push({
        x: item.x,
        right: item.x + item.width,
        y: item.y,
        height: item.height,
        runs: [{ text: text.trimStart(), bold: item.bold, italic: item.italic }],
      });
      continue;
    }
    const previous = current.runs.at(-1);
    const needsSpace =
      previous !== undefined &&
      !previous.text.endsWith(" ") &&
      !text.startsWith(" ") &&
      item.x - current.right > 1.2;
    const gapText = needsSpace ? ` ${text.trimStart()}` : text;
    appendRun(current.runs, {
      text: gapText,
      bold: item.bold,
      italic: item.italic,
    });
    current.right = Math.max(current.right, item.x + item.width);
    current.height = Math.max(current.height, item.height);
  }

  return lines.filter((line) => lineText(line));
}

export function pdfLinesToHtml(lines: PdfLine[]): string {
  const body = bodyHeight(lines);
  const html: string[] = [];
  let list: "ul" | "ol" | null = null;
  let paragraph: { x: number; y: number; html: string } | null = null;

  const closeList = () => {
    if (!list) return;
    html.push(`</${list}>`);
    list = null;
  };
  const closeParagraph = () => {
    if (!paragraph) return;
    html.push(`<p>${paragraph.html}</p>`);
    paragraph = null;
  };

  for (const line of lines) {
    const text = lineText(line);
    const marker = listMarker(text);
    const level = marker ? null : headingLevel(line, body);
    const content = renderRuns(line.runs, level === null);

    if (marker) {
      closeParagraph();
      if (list !== marker.kind) {
        closeList();
        html.push(`<${marker.kind}>`);
        list = marker.kind;
      }
      const stripped = content.replace(/^[•●▪◦‣∙*-]\s+|^\d+[.)]\s+/, "");
      html.push(`<li><p>${stripped}</p></li>`);
      continue;
    }

    closeList();
    if (level) {
      closeParagraph();
      html.push(`<h${level}>${escapeHtml(text)}</h${level}>`);
      continue;
    }

    const continues =
      paragraph !== null &&
      Math.abs(paragraph.x - line.x) <= 10 &&
      paragraph.y - line.y <= Math.max(body * 1.8, 16) &&
      /^[a-z0-9(]/.test(text);
    if (continues && paragraph) {
      paragraph.html = `${paragraph.html} ${content}`;
      paragraph.y = line.y;
      continue;
    }

    closeParagraph();
    paragraph = { x: line.x, y: line.y, html: content };
  }

  closeParagraph();
  closeList();
  return html.join("");
}

async function importPdf(filename: string, bytes: Uint8Array): Promise<ImportedDocument> {
  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new AppError("PDF files must be 2 MiB or smaller.", 400, "file_too_large");
  }

  const loading = getDocument({
    data: bytes,
    useSystemFonts: true,
    fontExtraProperties: true,
  });

  try {
    const pdf = await loading.promise;
    const lines: PdfLine[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      await page.getOperatorList();
      const content = await page.getTextContent();
      const items = [];
      for (const item of content.items) {
        if (!("str" in item) || !item.str) continue;
        const font = page.commonObjs.has(item.fontName) ? page.commonObjs.get(item.fontName) : null;
        const emphasis = fontEmphasis(font);
        items.push({
          str: item.str,
          x: item.transform[4] ?? 0,
          y: item.transform[5] ?? 0,
          height: item.height || Math.abs(item.transform[3] ?? 0),
          width: item.width,
          bold: emphasis.bold,
          italic: emphasis.italic,
        });
      }
      lines.push(...linesFromItems(items));
    }
    return finishImport(filename, pdfLinesToHtml(lines));
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("That PDF could not be read.", 400, "invalid_pdf");
  } finally {
    await loading.destroy();
  }
}

export async function importUploadedFile(
  filename: string,
  bytes: Uint8Array,
): Promise<ImportedDocument> {
  if (bytes.byteLength === 0) {
    throw new AppError("The file is empty.", 400, "empty_file");
  }

  const lower = filename.toLowerCase();
  if (lower.endsWith(".txt")) return importText(filename, bytes);
  if (lower.endsWith(".md") || lower.endsWith(".markdown")) {
    return importMarkdown(filename, bytes);
  }
  if (lower.endsWith(".pdf")) return importPdf(filename, bytes);

  throw new AppError(
    "Import a .txt, .md, or .pdf file.",
    400,
    "unsupported_type",
  );
}
