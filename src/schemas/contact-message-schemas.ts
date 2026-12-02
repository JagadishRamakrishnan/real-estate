import { z } from "zod";

export const createContactMessageSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase().max(320),
  interest: z.string().trim().min(2).max(80),
  message: z.string().trim().min(10).max(4000),
});

export const contactMessageListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.uuid().optional(),
});

export type CreateContactMessageInput = z.infer<
  typeof createContactMessageSchema
>;
export type ContactMessageListQuery = z.infer<
  typeof contactMessageListQuerySchema
>;
