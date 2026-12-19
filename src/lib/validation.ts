import { z } from "zod";
import { DEMO_EMAILS, MAX_CONTENT_LENGTH, MAX_TITLE_LENGTH } from "./limits";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(120);

export const loginSchema = z.object({
  email: z.enum(DEMO_EMAILS),
});

export const titleSchema = z
  .string()
  .trim()
  .min(1, "Title is required.")
  .max(MAX_TITLE_LENGTH, `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);

export const createDocumentSchema = z.object({
  title: titleSchema.optional(),
});

export const updateDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: z.string().max(MAX_CONTENT_LENGTH).optional(),
    revision: z.number().int().positive(),
  })
  .refine((value) => value.title !== undefined || value.content !== undefined, {
    message: "Provide a title or content to save.",
  });

export const shareSchema = z.object({
  email: emailSchema,
});
