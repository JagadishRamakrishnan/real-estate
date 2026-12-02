import { z } from "zod";

const propertyTypeSchema = z.enum([
  "VILLA",
  "APARTMENT",
  "HOUSE",
  "COMMERCIAL",
  "LAND",
]);

const propertyStatusSchema = z.enum(["DRAFT", "PUBLISHED", "SOLD", "RENTED"]);

const propertyFields = {
  title: z.string().trim().min(4).max(180),
  description: z.string().trim().min(20).max(10000),
  propertyType: propertyTypeSchema,
  price: z.coerce.number().finite().nonnegative().nullable().optional(),
  currency: z.string().trim().length(3).default("INR"),
  city: z.string().trim().min(2).max(100),
  locality: z.string().trim().min(2).max(140),
  bedrooms: z.coerce.number().int().min(0).max(50),
  bathrooms: z.coerce.number().int().min(0).max(50).nullable().optional(),
  area: z.coerce.number().finite().positive().max(100000000),
  areaUnit: z.string().trim().min(1).max(20).default("sq.ft."),
  areaDescription: z.string().trim().max(120).nullable().optional(),
  features: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  label: z.string().trim().max(80).nullable().optional(),
};

export const createPropertySchema = z
  .object({
    ...propertyFields,
    bedrooms: propertyFields.bedrooms.optional(),
  })
  .refine(
    (property) =>
      property.propertyType === "LAND" || property.bedrooms !== undefined,
    {
      message: "Bedrooms are required unless the property is land.",
      path: ["bedrooms"],
    },
  )
  .transform((property) => ({
    ...property,
    bedrooms: property.bedrooms ?? 0,
  }));

export const updatePropertySchema = z
  .object({
    title: propertyFields.title.optional(),
    description: propertyFields.description.optional(),
    propertyType: propertyTypeSchema.optional(),
    price: z.coerce.number().finite().nonnegative().nullable().optional(),
    currency: z.string().trim().length(3).optional(),
    city: propertyFields.city.optional(),
    locality: propertyFields.locality.optional(),
    bedrooms: propertyFields.bedrooms.optional(),
    bathrooms: z.coerce.number().int().min(0).max(50).nullable().optional(),
    area: z.coerce.number().finite().positive().max(100000000).optional(),
    areaUnit: z.string().trim().min(1).max(20).optional(),
    areaDescription: z.string().trim().max(120).nullable().optional(),
    features: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
    label: z.string().trim().max(80).nullable().optional(),
    status: propertyStatusSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const propertyIdParamsSchema = z.object({
  id: z.uuid(),
});

export const imageIdParamsSchema = z.object({
  id: z.uuid(),
  imageId: z.uuid(),
});

export const propertySearchSchema = z
  .object({
    city: z.string().trim().min(2).max(100).optional(),
    location: z.string().trim().min(2).max(140).optional(),
    minPrice: z.coerce.number().finite().nonnegative().optional(),
    maxPrice: z.coerce.number().finite().nonnegative().optional(),
    propertyType: propertyTypeSchema.optional(),
    bedrooms: z.coerce.number().int().min(0).max(50).optional(),
    sort: z.enum(["newest", "oldest", "price_asc", "price_desc"]).default("newest"),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.uuid().optional(),
  })
  .refine(
    (value) =>
      value.minPrice === undefined ||
      value.maxPrice === undefined ||
      value.minPrice <= value.maxPrice,
    {
      message: "minPrice must be less than or equal to maxPrice.",
      path: ["minPrice"],
    },
  );

export const managedPropertySearchSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.uuid().optional(),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type PropertySearchInput = z.infer<typeof propertySearchSchema>;
export type ManagedPropertySearchInput = z.infer<
  typeof managedPropertySearchSchema
>;
