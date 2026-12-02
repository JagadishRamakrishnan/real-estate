import { randomUUID } from "node:crypto";
import { Prisma, type Property, type PropertyImage } from "@prisma/client";
import type { Request, Response } from "express";
import { deleteCloudinaryAsset } from "../lib/cloudinary.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { AppError } from "../lib/app-error.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type {
  CreatePropertyInput,
  ManagedPropertySearchInput,
  PropertySearchInput,
  UpdatePropertyInput,
} from "../schemas/property-schemas.ts";
import type { AuthenticatedUser } from "../types/auth.ts";

type PropertyWithImages = Property & { images: PropertyImage[] };

function normalizeLocation(value: string): string {
  return value.trim().toLocaleLowerCase("en");
}

function propertyTypeLabel(value: Property["propertyType"]): string {
  return value.charAt(0) + value.slice(1).toLocaleLowerCase("en");
}

function formatPrice(price: Prisma.Decimal | null, currency: string): string {
  if (price === null) {
    return "Price on request";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(price));
}

export function serializeProperty(property: PropertyWithImages) {
  const firstImage = property.images[0];
  const area = property.area.toString();
  const isLand = property.propertyType === "LAND";

  return {
    id: property.id,
    slug: property.slug,
    title: property.title,
    description: property.description,
    propertyType: property.propertyType,
    type: propertyTypeLabel(property.propertyType),
    status: property.status,
    price: property.price?.toString() ?? null,
    priceLabel: formatPrice(property.price, property.currency),
    currency: property.currency,
    city: property.city,
    locality: property.locality,
    location:
      property.localityNormalized === property.cityNormalized
        ? property.city
        : `${property.locality}, ${property.city}`,
    bedrooms: isLand ? null : property.bedrooms,
    beds: isLand
      ? null
      : `${property.bedrooms} ${property.bedrooms === 1 ? "bedroom" : "bedrooms"}`,
    bathrooms: property.bathrooms,
    area,
    areaUnit: property.areaUnit,
    areaLabel: `${new Intl.NumberFormat("en-IN").format(Number(area))} ${property.areaUnit}`,
    areaDescription: property.areaDescription,
    features: property.features,
    label: property.label,
    image: firstImage?.secureUrl ?? null,
    images: property.images.map((image) => ({
      id: image.id,
      url: image.secureUrl,
      altText: image.altText,
      width: image.width,
      height: image.height,
      position: image.position,
    })),
    createdAt: property.createdAt,
    updatedAt: property.updatedAt,
  };
}

function createSlug(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 150);

  return `${base || "property"}-${randomUUID().slice(0, 8)}`;
}

export async function assertCanManageProperty(
  propertyId: string,
  user: AuthenticatedUser,
) {
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { id: true, ownerId: true },
  });

  if (!property) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property was not found.");
  }

  if (user.role !== "ADMIN" && property.ownerId !== user.id) {
    throw new AppError(403, "FORBIDDEN", "You cannot manage this property.");
  }

  return property;
}

function createPropertyWhere(filters: PropertySearchInput): Prisma.PropertyWhereInput {
  const where: Prisma.PropertyWhereInput = {
    status: "PUBLISHED",
  };

  if (filters.city) {
    where.cityNormalized = normalizeLocation(filters.city);
  }

  if (filters.location) {
    where.localityNormalized = normalizeLocation(filters.location);
  }

  if (filters.propertyType) {
    where.propertyType = filters.propertyType;
  }

  if (filters.bedrooms !== undefined) {
    where.bedrooms = filters.bedrooms;
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      ...(filters.minPrice === undefined
        ? {}
        : { gte: new Prisma.Decimal(filters.minPrice) }),
      ...(filters.maxPrice === undefined
        ? {}
        : { lte: new Prisma.Decimal(filters.maxPrice) }),
    };
  }

  return where;
}

function cursorFilter(
  sort: PropertySearchInput["sort"],
  cursor: { id: string; createdAt: Date; price: Prisma.Decimal | null },
): Prisma.PropertyWhereInput {
  if (sort === "newest" || sort === "oldest") {
    const direction = sort === "newest" ? "lt" : "gt";
    return {
      OR: [
        { createdAt: { [direction]: cursor.createdAt } },
        { createdAt: cursor.createdAt, id: { [direction]: cursor.id } },
      ],
    };
  }

  const isAscending = sort === "price_asc";
  const priceDirection = isAscending ? "gt" : "lt";
  const tieDirection = "gt";

  if (cursor.price === null) {
    return {
      price: null,
      id: { [tieDirection]: cursor.id },
    };
  }

  return {
    OR: [
      { price: { [priceDirection]: cursor.price } },
      { price: cursor.price, id: { [tieDirection]: cursor.id } },
      { price: null },
    ],
  };
}

function orderByForSort(
  sort: PropertySearchInput["sort"],
): Prisma.PropertyOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" }, { id: "asc" }];
    case "price_asc":
      return [{ price: { sort: "asc", nulls: "last" } }, { id: "asc" }];
    case "price_desc":
      return [{ price: { sort: "desc", nulls: "last" } }, { id: "asc" }];
    case "newest":
      return [{ createdAt: "desc" }, { id: "desc" }];
  }
}

export async function listProperties(request: Request, response: Response) {
  const filters = getValidatedData<PropertySearchInput>(request, "query");
  const where = createPropertyWhere(filters);

  if (filters.cursor) {
    const cursor = await prisma.property.findFirst({
      where: { id: filters.cursor, status: "PUBLISHED" },
      select: { id: true, price: true, createdAt: true },
    });

    if (!cursor) {
      throw new AppError(404, "CURSOR_NOT_FOUND", "The pagination cursor was not found.");
    }

    where.AND = [cursorFilter(filters.sort, cursor)];
  }

  const results = await prisma.property.findMany({
    where,
    include: { images: { orderBy: { position: "asc" } } },
    orderBy: orderByForSort(filters.sort),
    take: filters.limit + 1,
  });

  const hasMore = results.length > filters.limit;
  const pageResults = hasMore ? results.slice(0, filters.limit) : results;
  const lastResult = pageResults.at(-1);
  const nextCursor = hasMore ? lastResult?.id ?? null : null;

  sendSuccess(
    response,
    pageResults.map(serializeProperty),
    200,
    { limit: filters.limit, nextCursor, hasMore },
  );
}

export async function listManagedProperties(request: Request, response: Response) {
  const user = request.user;
  if (!user || (user.role !== "AGENT" && user.role !== "ADMIN")) {
    throw new AppError(403, "FORBIDDEN", "Only agents and administrators can view listings.");
  }

  const filters = getValidatedData<ManagedPropertySearchInput>(request, "query");
  const where: Prisma.PropertyWhereInput =
    user.role === "ADMIN" ? {} : { ownerId: user.id };

  if (filters.cursor) {
    const cursorProperty = await prisma.property.findFirst({
      where: {
        id: filters.cursor,
        ...(user.role === "ADMIN" ? {} : { ownerId: user.id }),
      },
      select: { id: true, createdAt: true },
    });

    if (!cursorProperty) {
      throw new AppError(404, "CURSOR_NOT_FOUND", "The pagination cursor was not found.");
    }

    where.AND = [
      {
        OR: [
          { createdAt: { lt: cursorProperty.createdAt } },
          {
            createdAt: cursorProperty.createdAt,
            id: { lt: cursorProperty.id },
          },
        ],
      },
    ];
  }

  const results = await prisma.property.findMany({
    where,
    include: {
      images: { orderBy: { position: "asc" } },
      owner: { select: { id: true, name: true, email: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: filters.limit + 1,
  });
  const hasMore = results.length > filters.limit;
  const pageResults = hasMore ? results.slice(0, filters.limit) : results;

  sendSuccess(
    response,
    pageResults.map((property) => ({
      ...serializeProperty(property),
      owner: property.owner,
    })),
    200,
    {
      limit: filters.limit,
      nextCursor: hasMore ? pageResults.at(-1)?.id ?? null : null,
      hasMore,
    },
  );
}

export async function getProperty(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const property = await prisma.property.findFirst({
    where: {
      id,
      status: "PUBLISHED",
    },
    include: { images: { orderBy: { position: "asc" } } },
  });

  if (!property) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property was not found.");
  }

  sendSuccess(response, serializeProperty(property));
}

export async function createProperty(request: Request, response: Response) {
  const input = getValidatedData<CreatePropertyInput>(request, "body");
  const user = request.user;

  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  const property = await prisma.property.create({
    data: {
      slug: createSlug(input.title),
      title: input.title,
      description: input.description,
      propertyType: input.propertyType,
      ...(input.price === undefined || input.price === null
        ? {}
        : { price: new Prisma.Decimal(input.price) }),
      currency: input.currency.toUpperCase(),
      city: input.city,
      cityNormalized: normalizeLocation(input.city),
      locality: input.locality,
      localityNormalized: normalizeLocation(input.locality),
      bedrooms: input.bedrooms,
      ...(input.bathrooms === undefined ? {} : { bathrooms: input.bathrooms }),
      area: new Prisma.Decimal(input.area),
      areaUnit: input.areaUnit,
      ...(input.areaDescription === undefined
        ? {}
        : { areaDescription: input.areaDescription }),
      features: input.features,
      ...(input.label === undefined ? {} : { label: input.label }),
      ownerId: user.id,
    },
    include: { images: true },
  });

  sendSuccess(response, serializeProperty(property), 201);
}

export async function updateProperty(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const input = getValidatedData<UpdatePropertyInput>(request, "body");
  const user = request.user;

  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  await assertCanManageProperty(id, user);

  if (input.status !== undefined && user.role !== "ADMIN") {
    throw new AppError(403, "ADMIN_REQUIRED", "Only administrators can change listing status.");
  }

  const data: Prisma.PropertyUpdateInput = {
    ...(input.title === undefined
      ? {}
      : { title: input.title, slug: createSlug(input.title) }),
    ...(input.description === undefined ? {} : { description: input.description }),
    ...(input.propertyType === undefined ? {} : { propertyType: input.propertyType }),
    ...(input.status === undefined ? {} : { status: input.status }),
    ...(input.price === undefined
      ? {}
      : { price: input.price === null ? null : new Prisma.Decimal(input.price) }),
    ...(input.currency === undefined ? {} : { currency: input.currency.toUpperCase() }),
    ...(input.city === undefined
      ? {}
      : { city: input.city, cityNormalized: normalizeLocation(input.city) }),
    ...(input.locality === undefined
      ? {}
      : {
          locality: input.locality,
          localityNormalized: normalizeLocation(input.locality),
        }),
    ...(input.bedrooms === undefined ? {} : { bedrooms: input.bedrooms }),
    ...(input.bathrooms === undefined ? {} : { bathrooms: input.bathrooms }),
    ...(input.area === undefined ? {} : { area: new Prisma.Decimal(input.area) }),
    ...(input.areaUnit === undefined ? {} : { areaUnit: input.areaUnit }),
    ...(input.areaDescription === undefined
      ? {}
      : { areaDescription: input.areaDescription }),
    ...(input.features === undefined ? {} : { features: input.features }),
    ...(input.label === undefined ? {} : { label: input.label }),
  };

  const property = await prisma.property.update({
    where: { id },
    data,
    include: { images: { orderBy: { position: "asc" } } },
  });

  sendSuccess(response, serializeProperty(property));
}

export async function deleteProperty(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const user = request.user;

  if (!user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  await assertCanManageProperty(id, user);
  const images = await prisma.propertyImage.findMany({
    where: { propertyId: id, publicId: { not: null } },
    select: { publicId: true },
  });

  for (const image of images) {
    if (image.publicId) {
      await deleteCloudinaryAsset(image.publicId);
    }
  }

  await prisma.property.delete({ where: { id } });
  sendSuccess(response, { id, deleted: true });
}

export async function getSimilarProperties(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const property = await prisma.property.findFirst({
    where: { id, status: "PUBLISHED" },
    select: {
      id: true,
      propertyType: true,
      cityNormalized: true,
      localityNormalized: true,
      price: true,
    },
  });

  if (!property) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property was not found.");
  }

  const locationFilter: Prisma.PropertyWhereInput = {
    OR: [
      { localityNormalized: property.localityNormalized },
      { cityNormalized: property.cityNormalized },
    ],
  };
  const priceFilter: Prisma.PropertyWhereInput[] = [];

  if (property.price !== null) {
    const range = property.price.mul(0.25);
    priceFilter.push({
      price: {
        gte: property.price.sub(range),
        lte: property.price.add(range),
      },
    });
  }

  const similar = await prisma.property.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: property.id },
      propertyType: property.propertyType,
      AND: [locationFilter, ...priceFilter],
    },
    include: { images: { orderBy: { position: "asc" } } },
    orderBy: [{ price: { sort: "asc", nulls: "last" } }, { id: "asc" }],
    take: 6,
  });

  sendSuccess(response, similar.map(serializeProperty));
}
