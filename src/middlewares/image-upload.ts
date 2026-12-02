import multer from "multer";
import { env } from "../config/env.ts";
import { AppError } from "../lib/app-error.ts";

const acceptedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: env.MAX_UPLOAD_FILES,
    fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024,
  },
  fileFilter: (_request, file, callback) => {
    if (!acceptedImageTypes.has(file.mimetype)) {
      callback(
        new AppError(
          415,
          "UNSUPPORTED_IMAGE_TYPE",
          "Only JPEG, PNG, and WebP images are accepted.",
        ),
      );
      return;
    }

    callback(null, true);
  },
});
