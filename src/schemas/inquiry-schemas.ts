import { z } from "zod";

export const submitInquiryParamsSchema = z.object({
  propertyId: z.uuid(),
});

export const submitInquirySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase().max(320),
  phone: z.string().trim().min(5).max(32).optional(),
  message: z.string().trim().min(10).max(4000),
});

export const inquiryStatusSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CLOSED"]),
});

export const inquiryIdParamsSchema = z.object({
  id: z.uuid(),
});

export const inquiryListQuerySchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CLOSED"]).optional(),
  propertyId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.uuid().optional(),
});

export type SubmitInquiryInput = z.infer<typeof submitInquirySchema>;
export type InquiryListQuery = z.infer<typeof inquiryListQuerySchema>;
