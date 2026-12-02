import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { cloudinaryConfigured, env } from "../config/env.ts";
import { AppError } from "./app-error.ts";

if (
  cloudinaryConfigured &&
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET
) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadedCloudinaryAsset {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
}

export function uploadCloudinaryImage(
  buffer: Buffer,
  folder: string,
): Promise<UploadedCloudinaryAsset> {
  if (!cloudinaryConfigured) {
    throw new AppError(
      503,
      "IMAGE_STORAGE_NOT_CONFIGURED",
      "Image uploads are unavailable until Cloudinary is configured.",
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result: UploadApiResponse | undefined) => {
        if (error) {
          console.error("Cloudinary image upload failed.", error);
          reject(
            new AppError(
              502,
              "IMAGE_UPLOAD_FAILED",
              "Cloudinary could not store the image.",
            ),
          );
          return;
        }

        if (!result) {
          reject(
            new AppError(
              502,
              "IMAGE_UPLOAD_FAILED",
              "Cloudinary returned no image details.",
            ),
          );
          return;
        }

        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!cloudinaryConfigured) {
    throw new AppError(
      503,
      "IMAGE_STORAGE_NOT_CONFIGURED",
      "Image deletion is unavailable until Cloudinary is configured.",
    );
  }

  let result: { result: string };
  try {
    result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
  } catch (error) {
    console.error("Cloudinary image deletion failed.", error);
    throw new AppError(
      502,
      "IMAGE_DELETE_FAILED",
      "Cloudinary could not delete the image.",
    );
  }

  if (result.result !== "ok" && result.result !== "not found") {
    throw new AppError(
      502,
      "IMAGE_DELETE_FAILED",
      "Cloudinary did not confirm image deletion.",
    );
  }
}
