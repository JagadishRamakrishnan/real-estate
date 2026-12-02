import type { Request, Response } from "express";
import { sendSuccess } from "../lib/api-response.ts";
import { AppError } from "../lib/app-error.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import { serializeProperty } from "./property-controller.ts";

export async function listWishlist(request: Request, response: Response) {
  const user = request.user;

  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  const items = await prisma.wishlistItem.findMany({
    where: {
      userId: user.id,
      property: { status: "PUBLISHED" },
    },
    include: {
      property: {
        include: { images: { orderBy: { position: "asc" } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  sendSuccess(response, items.map((item) => serializeProperty(item.property)));
}

export async function addWishlistItem(request: Request, response: Response) {
  const user = request.user;

  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  const { propertyId } = getValidatedData<{ propertyId: string }>(request, "params");
  const property = await prisma.property.findFirst({
    where: { id: propertyId, status: "PUBLISHED" },
    select: { id: true },
  });

  if (!property) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property was not found.");
  }

  await prisma.wishlistItem.upsert({
    where: {
      userId_propertyId: { userId: user.id, propertyId },
    },
    create: { userId: user.id, propertyId },
    update: {},
  });

  sendSuccess(response, { propertyId, saved: true }, 201);
}

export async function removeWishlistItem(request: Request, response: Response) {
  const user = request.user;

  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  const { propertyId } = getValidatedData<{ propertyId: string }>(request, "params");
  await prisma.wishlistItem.deleteMany({
    where: { userId: user.id, propertyId },
  });

  sendSuccess(response, { propertyId, saved: false });
}
