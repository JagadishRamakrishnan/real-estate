import type { Request, Response } from "express";
import { deleteCloudinaryAsset, uploadCloudinaryImage } from "../lib/cloudinary.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { AppError } from "../lib/app-error.ts";
import { prisma } from "../lib/prisma.ts";
import { assertCanManageProperty } from "./property-controller.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type { AuthenticatedUser } from "../types/auth.ts";
import type { PropertyImage } from "@prisma/client";
import type { UploadedCloudinaryAsset } from "../lib/cloudinary.ts";

const maxImagesPerProperty = 20;

async function getManager(request: Request, propertyId: string): Promise<AuthenticatedUser> {
  const user = request.user;
  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  await assertCanManageProperty(propertyId, user);
  return user;
}

export async function uploadPropertyImages(request: Request, response: Response) {
  const { id: propertyId } = getValidatedData<{ id: string }>(request, "params");
  await getManager(request, propertyId);

  const files = request.files;
  if (!Array.isArray(files) || files.length === 0) {
    throw new AppError(400, "IMAGES_REQUIRED", "Select at least one image to upload.");
  }

  const [imageCount, lastImage] = await Promise.all([
    prisma.propertyImage.count({ where: { propertyId } }),
    prisma.propertyImage.findFirst({
      where: { propertyId },
      orderBy: { position: "desc" },
      select: { position: true },
    }),
  ]);

  if (imageCount + files.length > maxImagesPerProperty) {
    throw new AppError(
      400,
      "IMAGE_LIMIT_EXCEEDED",
      `A property can have at most ${maxImagesPerProperty} images.`,
    );
  }

  const uploadedAssets: UploadedCloudinaryAsset[] = [];
  let records: PropertyImage[];
  try {
    for (const file of files) {
      uploadedAssets.push(
        await uploadCloudinaryImage(
          file.buffer,
          `real-estate/properties/${propertyId}`,
        ),
      );
    }

    const firstPosition = (lastImage?.position ?? -1) + 1;
    records = await prisma.$transaction(
      uploadedAssets.map((asset, index) =>
        prisma.propertyImage.create({
          data: {
            propertyId,
            secureUrl: asset.secureUrl,
            publicId: asset.publicId,
            width: asset.width,
            height: asset.height,
            position: firstPosition + index,
          },
        }),
      ),
    );

  } catch (error) {
    const cleanupResults = await Promise.allSettled(
      uploadedAssets.map((asset) => deleteCloudinaryAsset(asset.publicId)),
    );
    const cleanupFailures = cleanupResults.filter(
      (result) => result.status === "rejected",
    );

    if (cleanupFailures.length > 0) {
      console.error("Cloudinary cleanup failed after an image upload error.", cleanupFailures);
    }

    throw error;
  }

  sendSuccess(
    response,
    records.map((image) => ({
      id: image.id,
      url: image.secureUrl,
      altText: image.altText,
      width: image.width,
      height: image.height,
      position: image.position,
    })),
    201,
  );
}

export async function deletePropertyImage(request: Request, response: Response) {
  const { id: propertyId, imageId } = getValidatedData<{
    id: string;
    imageId: string;
  }>(request, "params");
  await getManager(request, propertyId);

  const image = await prisma.propertyImage.findFirst({
    where: { id: imageId, propertyId },
  });

  if (!image) {
    throw new AppError(404, "IMAGE_NOT_FOUND", "Property image was not found.");
  }

  if (image.publicId) {
    await deleteCloudinaryAsset(image.publicId);
  }

  await prisma.propertyImage.delete({ where: { id: image.id } });
  sendSuccess(response, { id: image.id, deleted: true });
}
