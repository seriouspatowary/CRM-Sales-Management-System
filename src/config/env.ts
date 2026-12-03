import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3010),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  MONGODB_URI: z.string().min(1),

  DB_MAX_POOL_SIZE: z.coerce
    .number()
    .int()
    .positive()
    .default(20),

  DB_MIN_POOL_SIZE: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(2),

  JWT_ACCESS_SECRET: z.string().min(32),

  JWT_ACCESS_EXPIRY: z
    .string()
    .regex(/^\d+[smhd]$/)
    .default("15m"),

  REFRESH_TOKEN_EXPIRY_DAYS: z.coerce
    .number()
    .int()
    .positive()
    .default(7),

  CLIENT_ORIGIN: z.string().url(),

  ADMIN_NAME: z.string().trim().min(2).optional(),

  ADMIN_EMAIL: z.string().email().optional(),

  ADMIN_PHONE: z.string().min(10).optional(),

  ADMIN_PASSWORD: z.string().min(8).optional(),
}).refine(
  (data) => data.DB_MIN_POOL_SIZE <= data.DB_MAX_POOL_SIZE,
  {
    message: "Minimum pool size cannot exceed maximum pool size",
    path: ["DB_MIN_POOL_SIZE"],
  }
);

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Invalid environment configuration:",
    result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }))
  );

  process.exit(1);
}

export const env = result.data;