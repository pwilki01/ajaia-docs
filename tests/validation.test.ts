import { describe, expect, it } from "vitest";
import { titleSchema, updateDocumentSchema } from "@/lib/validation";

describe("validation", () => {
  it("rejects an empty title", () => {
    expect(() => titleSchema.parse("   ")).toThrow();
  });

  it("requires a revision when saving", () => {
    expect(() => updateDocumentSchema.parse({ title: "Ok" })).toThrow();
  });
});
