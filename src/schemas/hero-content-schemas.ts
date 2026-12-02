import { z } from "zod";

const heroPageSchema = z.enum([
  "HOME",
  "ABOUT",
  "CONTACT",
  "PROJECTS",
  "PROPERTIES",
  "SERVICES",
]);

const optionalEyebrow = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().trim().max(80).nullable().optional(),
);

const optionalSearchTitle = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().trim().max(80).nullable().optional(),
);

const optionalHeroImageUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.url().max(2048).optional(),
);

const optionalCardImageUrl = z.preprocess(
  (value) => (value === "" ? null : value),
  z.union([z.url().max(2048), z.null()]).optional(),
);

const optionalCardTitle = z.preprocess(
  (value) => (value === "" ? null : value),
  z.string().trim().max(80).nullable().optional(),
);

const heroTextFields = {
  eyebrow: optionalEyebrow,
  searchTitle: optionalSearchTitle,
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(500),
  imageUrl: optionalHeroImageUrl,
  card1Title: optionalCardTitle,
  card1ImageUrl: optionalCardImageUrl,
  card2Title: optionalCardTitle,
  card2ImageUrl: optionalCardImageUrl,
};

export const heroPageParamsSchema = z.object({
  page: heroPageSchema,
});

export const heroContentIdParamsSchema = z.object({
  id: z.uuid(),
});

export const createHeroContentSchema = z.object({
  ...heroTextFields,
  page: heroPageSchema,
  position: z.coerce.number().int().min(0).max(999),
});

export const updateHeroContentSchema = z.object({
  eyebrow: optionalEyebrow,
  searchTitle: optionalSearchTitle,
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(2).max(500).optional(),
  imageUrl: optionalHeroImageUrl,
  card1Title: optionalCardTitle,
  card1ImageUrl: optionalCardImageUrl,
  card2Title: optionalCardTitle,
  card2ImageUrl: optionalCardImageUrl,
  position: z.coerce.number().int().min(0).max(999).optional(),
});

export type CreateHeroContentInput = z.infer<typeof createHeroContentSchema>;
export type UpdateHeroContentInput = z.infer<typeof updateHeroContentSchema>;
export type HeroPage = z.infer<typeof heroPageSchema>;
