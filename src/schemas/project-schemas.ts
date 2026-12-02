import { z } from "zod";

const projectFields = {
  name: z.string().trim().min(2).max(120),
  place: z.string().trim().min(2).max(180),
  status: z.string().trim().min(2).max(80),
  type: z.string().trim().min(2).max(100),
  image: z.url().max(2048),
};

export const projectIdParamsSchema = z.object({
  id: z.uuid(),
});

export const projectListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(50),
  cursor: z.uuid().optional(),
});

export const createProjectSchema = z.object(projectFields);

export const updateProjectSchema = z
  .object({
    name: projectFields.name.optional(),
    place: projectFields.place.optional(),
    status: projectFields.status.optional(),
    type: projectFields.type.optional(),
    image: projectFields.image.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectListQuery = z.infer<typeof projectListQuerySchema>;
