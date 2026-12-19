import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { importTextFile } from "@/lib/importer";
import { MAX_IMPORT_BYTES } from "@/lib/limits";

function bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

describe("text import", () => {
  it("turns a txt file into escaped editable HTML", () => {
    const imported = importTextFile(
      "notes.txt",
      bytes("Hello <b>team</b>\n\nSecond paragraph"),
    );
    expect(imported.title).toBe("notes");
    expect(imported.content).toContain("Hello &lt;b&gt;team&lt;/b&gt;");
    expect(imported.content).toContain("<p>Second paragraph</p>");
  });

  it("rejects unsupported, blank, binary, and oversized files", () => {
    expect(() => importTextFile("notes.md", bytes("hi"))).toThrow(AppError);
    expect(() => importTextFile("notes.txt", bytes("   \n"))).toThrow(AppError);
    expect(() => importTextFile("notes.txt", new Uint8Array([0, 1, 2]))).toThrow(AppError);
    expect(() =>
      importTextFile("notes.txt", new Uint8Array(MAX_IMPORT_BYTES + 1).fill(97)),
    ).toThrow(AppError);
  });
});
