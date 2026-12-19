import { describe, expect, it } from "vitest";
import { documentToMarkdown, exportFileName } from "@/lib/markdown-export";

describe("documentToMarkdown", () => {
  it("converts headings, marks, and nested lists", () => {
    const markdown = documentToMarkdown({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Plan" }] },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Bold ", marks: [{ type: "bold" }] },
            { type: "text", text: "and " },
            { type: "text", text: "italic", marks: [{ type: "italic" }] },
            { type: "text", text: " " },
            { type: "text", text: "under", marks: [{ type: "underline" }] },
          ],
        },
        {
          type: "orderedList",
          attrs: { start: 1 },
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "First" }] },
                {
                  type: "bulletList",
                  content: [
                    {
                      type: "listItem",
                      content: [{ type: "paragraph", content: [{ type: "text", text: "Child" }] }],
                    },
                  ],
                },
              ],
            },
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Second" }] }],
            },
          ],
        },
        { type: "paragraph" },
      ],
    });
    expect(markdown).toBe(
      "## Plan\n\n**Bold** and *italic* <u>under</u>\n\n1. First\n   - Child\n2. Second\n",
    );
  });

  it("escapes Markdown syntax typed as plain text", () => {
    const markdown = documentToMarkdown({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "# not a heading *or* <b>" }] },
      ],
    });
    expect(markdown).toBe("\\# not a heading \\*or\\* \\<b\\>\n");
  });

  it("builds safe file names", () => {
    expect(exportFileName('Q3: plan / "draft"', "md")).toBe("Q3 plan draft.md");
    expect(exportFileName("   ", "md")).toBe("document.md");
  });
});
