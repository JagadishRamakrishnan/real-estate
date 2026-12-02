import { randomUUID } from "node:crypto";
import type { HeroContent } from "@prisma/client";
import type { Request, Response } from "express";
import {
  deleteCloudinaryAsset,
  uploadCloudinaryImage,
} from "../lib/cloudinary.ts";
import type { UploadedCloudinaryAsset } from "../lib/cloudinary.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { AppError } from "../lib/app-error.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type {
  CreateHeroContentInput,
  HeroPage,
  UpdateHeroContentInput,
} from "../schemas/hero-content-schemas.ts";

function serializeHeroContent(hero: HeroContent) {
  const {
    imagePublicId: _imagePublicId,
    ...publicHero
  } = hero;
  return publicHero;
}

function hasHeroCards(hero: HeroContent) {
  return [
    hero.card1Title && hero.card1ImageUrl
      ? {
          id: `${hero.id}-card-1`,
          image: hero.card1ImageUrl,
          title: hero.card1Title,
          position: "left" as const,
        }
      : null,
    hero.card2Title && hero.card2ImageUrl
      ? {
          id: `${hero.id}-card-2`,
          image: hero.card2ImageUrl,
          title: hero.card2Title,
          position: "right" as const,
        }
      : null,
  ].filter((card) => card !== null);
}

function serializePublicHero(hero: HeroContent) {
  const { card1Title: _card1Title, card1ImageUrl: _card1ImageUrl,
    card2Title: _card2Title, card2ImageUrl: _card2ImageUrl,
    imagePublicId: _imagePublicId, ...content } = hero;

  return { ...content, cards: hasHeroCards(hero) };
}

async function uploadRequestImage(
  request: Request,
  heroId: string,
): Promise<UploadedCloudinaryAsset | undefined> {
  if (!request.file) return undefined;
  return uploadCloudinaryImage(
    request.file.buffer,
    `real-estate/heroes/${heroId}`,
  );
}

async function cleanupUploadedAsset(
  asset: UploadedCloudinaryAsset | undefined,
  message: string,
) {
  if (!asset) return;
  try {
    await deleteCloudinaryAsset(asset.publicId);
  } catch (error) {
    console.error(message, error);
  }
}

export async function listPublicHeroContent(
  request: Request,
  response: Response,
) {
  const { page } = getValidatedData<{ page: HeroPage }>(request, "params");
  const heroes = await prisma.heroContent.findMany({
    where: { page },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
  sendSuccess(response, heroes.map(serializePublicHero));
}

export async function listManagedHeroContent(
  _request: Request,
  response: Response,
) {
  const heroes = await prisma.heroContent.findMany({
    orderBy: [{ page: "asc" }, { position: "asc" }, { createdAt: "asc" }],
  });
  sendSuccess(response, heroes.map(serializeHeroContent));
}

export async function createHeroContent(request: Request, response: Response) {
  const input = getValidatedData<CreateHeroContentInput>(request, "body");
  if (!request.file && !input.imageUrl) {
    throw new AppError(
      400,
      "HERO_IMAGE_REQUIRED",
      "Choose an image to upload or provide an image URL.",
    );
  }

  if (input.page !== "HOME") {
    const existing = await prisma.heroContent.findFirst({
      where: { page: input.page },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(
        409,
        "HERO_CONTENT_EXISTS",
        "This page already has hero content. Edit its existing content instead.",
      );
    }

    if (input.position !== 0) {
      throw new AppError(
        400,
        "INVALID_HERO_POSITION",
        "A page hero must use position 0.",
      );
    }
  }

  const provisionalId = randomUUID();
  const asset = await uploadRequestImage(request, provisionalId);
  const imageUrl = asset?.secureUrl ?? input.imageUrl;
  if (!imageUrl) {
    throw new AppError(
      400,
      "HERO_IMAGE_REQUIRED",
      "Choose an image to upload or provide an image URL.",
    );
  }

  let hero: HeroContent;
  try {
    hero = await prisma.heroContent.create({
      data: {
        id: provisionalId,
        page: input.page,
        position: input.position,
        eyebrow: input.eyebrow ?? null,
        searchTitle: input.searchTitle ?? null,
        title: input.title,
        description: input.description,
        imageUrl,
        imagePublicId: asset?.publicId ?? null,
        card1Title: input.card1Title ?? null,
        card1ImageUrl: input.card1ImageUrl ?? null,
        card2Title: input.card2Title ?? null,
        card2ImageUrl: input.card2ImageUrl ?? null,
      },
    });
  } catch (error) {
    await cleanupUploadedAsset(
      asset,
      "Cloudinary cleanup failed after hero creation failed.",
    );
    throw error;
  }

  sendSuccess(response, serializeHeroContent(hero), 201);
}

export async function updateHeroContent(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const input = getValidatedData<UpdateHeroContentInput>(request, "body");
  const existing = await prisma.heroContent.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "HERO_CONTENT_NOT_FOUND", "Hero content was not found.");
  }

  const hasTextChanges = Object.values(input).some((value) => value !== undefined);
  if (!request.file && !hasTextChanges) {
    throw new AppError(
      400,
      "HERO_UPDATE_EMPTY",
      "Provide hero content changes or an image to upload.",
    );
  }
  if (existing.page !== "HOME" && input.position !== undefined && input.position !== 0) {
    throw new AppError(
      400,
      "INVALID_HERO_POSITION",
      "A page hero must use position 0.",
    );
  }

  const asset = await uploadRequestImage(request, id);
  let hero: HeroContent;
  try {
    hero = await prisma.heroContent.update({
      where: { id },
      data: {
        ...(input.position === undefined ? {} : { position: input.position }),
        ...(input.eyebrow === undefined ? {} : { eyebrow: input.eyebrow }),
        ...(input.searchTitle === undefined
          ? {}
          : { searchTitle: input.searchTitle }),
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(asset
          ? { imageUrl: asset.secureUrl, imagePublicId: asset.publicId }
          : input.imageUrl !== undefined
            ? { imageUrl: input.imageUrl, imagePublicId: null }
            : {}),
        ...(input.card1Title === undefined ? {} : { card1Title: input.card1Title }),
        ...(input.card1ImageUrl === undefined
          ? {}
          : { card1ImageUrl: input.card1ImageUrl }),
        ...(input.card2Title === undefined ? {} : { card2Title: input.card2Title }),
        ...(input.card2ImageUrl === undefined
          ? {}
          : { card2ImageUrl: input.card2ImageUrl }),
      },
    });
  } catch (error) {
    await cleanupUploadedAsset(
      asset,
      "Cloudinary cleanup failed after hero update failed.",
    );
    throw error;
  }

  if (
    existing.imagePublicId &&
    (asset !== undefined || input.imageUrl !== undefined)
  ) {
    try {
      await deleteCloudinaryAsset(existing.imagePublicId);
    } catch (error) {
      console.error("Could not remove the replaced hero image.", error);
    }
  }

  sendSuccess(response, serializeHeroContent(hero));
}

export async function deleteHeroContent(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const hero = await prisma.heroContent.findUnique({ where: { id } });

  if (!hero) {
    throw new AppError(404, "HERO_CONTENT_NOT_FOUND", "Hero content was not found.");
  }
  if (hero.page !== "HOME") {
    throw new AppError(
      400,
      "PAGE_HERO_REQUIRED",
      "A page hero cannot be removed; edit its content instead.",
    );
  }

  const homeHeroCount = await prisma.heroContent.count({
    where: { page: "HOME" },
  });
  if (homeHeroCount <= 1) {
    throw new AppError(
      400,
      "HOME_HERO_REQUIRED",
      "At least one homepage hero slide must remain.",
    );
  }

  await prisma.heroContent.delete({ where: { id } });
  if (hero.imagePublicId) {
    try {
      await deleteCloudinaryAsset(hero.imagePublicId);
    } catch (error) {
      console.error("Could not remove the deleted hero image.", error);
    }
  }
  sendSuccess(response, { id, deleted: true });
}

