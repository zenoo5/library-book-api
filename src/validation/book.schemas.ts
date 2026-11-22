import { z } from "zod";

const requiredBookFields = {
  title: z.string().min(1),
  author: z.string().min(1),
  genre: z.string().min(1),
};

export const createBookSchema = z.object({
  ...requiredBookFields,
  available: z.boolean().optional().default(true),
}).strict();

export const updateBookSchema = z.object({
  ...requiredBookFields,
  available: z.boolean(),
}).partial().strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one field must be provided",
});

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
