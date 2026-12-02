import { Prisma } from "@prisma/client";
import type { Request, Response } from "express";
import { AppError } from "../lib/app-error.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type {
  ContactMessageListQuery,
  CreateContactMessageInput,
} from "../schemas/contact-message-schemas.ts";

export async function createContactMessage(
  request: Request,
  response: Response,
) {
  const input = getValidatedData<CreateContactMessageInput>(request, "body");
  const contactMessage = await prisma.contactMessage.create({
    data: input,
    select: { id: true, createdAt: true },
  });

  sendSuccess(response, contactMessage, 201);
}

export async function listContactMessages(
  request: Request,
  response: Response,
) {
  const filters = getValidatedData<ContactMessageListQuery>(request, "query");
  const where: Prisma.ContactMessageWhereInput = {};

  if (filters.cursor) {
    const cursor = await prisma.contactMessage.findUnique({
      where: { id: filters.cursor },
      select: { id: true, createdAt: true },
    });

    if (!cursor) {
      throw new AppError(404, "CURSOR_NOT_FOUND", "The pagination cursor was not found.");
    }

    where.OR = [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } },
    ];
  }

  const results = await prisma.contactMessage.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: filters.limit + 1,
  });
  const hasMore = results.length > filters.limit;
  const pageResults = hasMore ? results.slice(0, filters.limit) : results;

  sendSuccess(response, pageResults, 200, {
    limit: filters.limit,
    nextCursor: hasMore ? pageResults.at(-1)?.id ?? null : null,
    hasMore,
  });
}
