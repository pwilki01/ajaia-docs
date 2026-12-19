import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { importUploadedFile } from "@/lib/importer";
import { MAX_CONTENT_LENGTH, MAX_IMPORT_BYTES } from "@/lib/limits";

function bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function samplePdf(text: string): Uint8Array {
  const stream = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf));
}

function formattedPdf(): Uint8Array {
  const stream = [
    "BT",
    "/F2 18 Tf 20 150 Td (Plan Title) Tj",
    "/F1 12 Tf 0 -28 Td (Use ) Tj",
    "/F2 12 Tf (bold) Tj",
    "/F1 12 Tf ( and ) Tj",
    "/F3 12 Tf (italic) Tj",
    "/F1 12 Tf ( text.) Tj",
    "0 -20 Td (- First item) Tj",
    "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf));
}

describe("file import", () => {
  it("turns a txt file into escaped editable HTML", async () => {
    const imported = await importUploadedFile(
      "notes.txt",
      bytes("Hello <b>team</b>\n\nSecond paragraph"),
    );
    expect(imported.title).toBe("notes");
    expect(imported.content).toContain("Hello &lt;b&gt;team&lt;/b&gt;");
    expect(imported.content).toContain("<p>Second paragraph</p>");
  });

  it("turns Markdown headings, emphasis, and lists into editor HTML", async () => {
    const imported = await importUploadedFile(
      "notes.md",
      bytes("# Plan\n\nUse **bold** and *italic*.\n\n- One\n- Two\n\n1. First"),
    );
    expect(imported.title).toBe("notes");
    expect(imported.content).toContain("<h1>Plan</h1>");
    expect(imported.content).toContain("<strong>bold</strong>");
    expect(imported.content).toContain("<em>italic</em>");
    expect(imported.content).toContain("<li><p>One</p></li>");
    expect(imported.content).toContain("<li><p>First</p></li>");
  });

  it("turns a PDF file into editable HTML", async () => {
    const imported = await importUploadedFile("notes.pdf", samplePdf("Imported from PDF"));
    expect(imported.title).toBe("notes");
    expect(imported.content).toContain("Imported from PDF");
  });

  it("keeps PDF headings, bold, italic, and lists", async () => {
    const imported = await importUploadedFile("brief.pdf", formattedPdf());
    expect(imported.content).toContain("<h1>Plan Title</h1>");
    expect(imported.content).toContain("<strong>bold</strong>");
    expect(imported.content).toContain("<em>italic</em>");
    expect(imported.content).toContain("<li><p>First item</p></li>");
  });

  it("rejects unsupported, blank, binary, and oversized files", async () => {
    await expect(importUploadedFile("notes.docx", bytes("hi"))).rejects.toBeInstanceOf(AppError);
    await expect(importUploadedFile("notes.txt", bytes("   \n"))).rejects.toBeInstanceOf(AppError);
    await expect(importUploadedFile("notes.txt", new Uint8Array([0, 1, 2]))).rejects.toBeInstanceOf(
      AppError,
    );
    await expect(
      importUploadedFile("notes.txt", new Uint8Array(MAX_IMPORT_BYTES + 1).fill(97)),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("keeps a 256 KiB file storable after HTML escaping", async () => {
    const imported = await importUploadedFile("quotes.txt", bytes("&".repeat(MAX_IMPORT_BYTES)));
    expect(imported.content.length).toBeLessThanOrEqual(MAX_CONTENT_LENGTH);
    expect(imported.content).toContain("&amp;");
  });
});
