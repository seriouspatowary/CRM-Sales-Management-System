import { z } from "zod";

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254),

    password: z
      .string()
      .min(1, "Password is required")
      .refine(
        (password) =>
          Buffer.byteLength(password, "utf8") <= 72,
        "Invalid password"
      ),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;