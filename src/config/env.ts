import "dotenv/config";
import { z } from "zod";

const optionalCredential = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);
const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z.string().url(),
    CLIENT_URL: z.string().url().default("http://localhost:3000"),
    DASHBOARD_URL: z.string().url().default("http://localhost:3001"),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
    JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().min(3600).default(604800),
    CLOUDINARY_CLOUD_NAME: optionalCredential,
    CLOUDINARY_API_KEY: optionalCredential,
    CLOUDINARY_API_SECRET: optionalCredential,
    MAX_UPLOAD_FILES: z.coerce.number().int().min(1).max(5).default(5),
    MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(1).max(10).default(5),
  })
  .superRefine((values, context) => {
    const cloudinaryValues = [
      values.CLOUDINARY_CLOUD_NAME,
      values.CLOUDINARY_API_KEY,
      values.CLOUDINARY_API_SECRET,
    ];
    const configuredCount = cloudinaryValues.filter(Boolean).length;

    if (configuredCount !== 0 && configuredCount !== cloudinaryValues.length) {
      context.addIssue({
        code: "custom",
        message: "Set all three Cloudinary credentials or leave all three empty.",
        path: ["CLOUDINARY_CLOUD_NAME"],
      });
    }

    if (values.JWT_ACCESS_SECRET === values.JWT_REFRESH_SECRET) {
      context.addIssue({
        code: "custom",
        message: "Access and refresh token secrets must be different.",
        path: ["JWT_REFRESH_SECRET"],
      });
    }
  });

export const env = envSchema.parse(process.env);

export const cloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET,
);
