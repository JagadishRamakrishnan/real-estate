import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../lib/app-error.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type {
  InquiryListQuery,
  SubmitInquiryInput,
} from "../schemas/inquiry-schemas.ts";

export async function submitInquiry(request: Request, response: Response) {
  const { propertyId } = getValidatedData<{ propertyId: string }>(
    request,
    "params",
  );
  const input = getValidatedData<SubmitInquiryInput>(request, "body");
  const property = await prisma.property.findFirst({
    where: { id: propertyId, status: "PUBLISHED" },
    select: { id: true },
  });

  if (!property) {
    throw new AppError(404, "PROPERTY_NOT_FOUND", "Property was not found.");
  }

  const existingInquiry = await prisma.inquiry.findUnique({
    where: {
      propertyId_email: {
        propertyId,
        email: input.email,
      },
    },
    select: { id: true },
  });

  if (existingInquiry) {
    throw new AppError(
      409,
      "DUPLICATE_INQUIRY",
      "An enquiry with this email has already been submitted for this property.",
    );
  }

  const inquiry = await prisma.inquiry.create({
    data: {
      propertyId,
      fullName: input.fullName,
      email: input.email,
      ...(input.phone === undefined ? {} : { phone: input.phone }),
      message: input.message,
    },
    select: {
      id: true,
      propertyId: true,
      status: true,
      createdAt: true,
    },
  });

  sendSuccess(response, inquiry, 201);
}

export async function listInquiries(request: Request, response: Response) {
  const user = request.user;
  if (!user || (user.role !== "AGENT" && user.role !== "ADMIN")) {
    throw new AppError(403, "FORBIDDEN", "Only agents and administrators can view enquiries.");
  }

  const filters = getValidatedData<InquiryListQuery>(request, "query");
  const where: Prisma.InquiryWhereInput = {
    ...(filters.status === undefined ? {} : { status: filters.status }),
    ...(filters.propertyId === undefined
      ? {}
      : { propertyId: filters.propertyId }),
    ...(user.role === "ADMIN"
      ? {}
      : { property: { is: { ownerId: user.id } } }),
  };

  if (filters.cursor) {
    const cursorInquiry = await prisma.inquiry.findFirst({
      where: {
        id: filters.cursor,
        ...(user.role === "ADMIN"
          ? {}
          : { property: { is: { ownerId: user.id } } }),
      },
      select: { id: true, createdAt: true },
    });

    if (!cursorInquiry) {
      throw new AppError(404, "CURSOR_NOT_FOUND", "The pagination cursor was not found.");
    }

    where.AND = [
      {
        OR: [
          { createdAt: { lt: cursorInquiry.createdAt } },
          {
            createdAt: cursorInquiry.createdAt,
            id: { lt: cursorInquiry.id },
          },
        ],
      },
    ];
  }

  const results = await prisma.inquiry.findMany({
    where,
    take: filters.limit + 1,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      propertyId: true,
      fullName: true,
      email: true,
      phone: true,
      message: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      property: {
        select: {
          title: true,
          city: true,
          locality: true,
          ownerId: true,
        },
      },
    },
  });

  const hasMore = results.length > filters.limit;
  const pageResults = hasMore ? results.slice(0, filters.limit) : results;
  sendSuccess(response, pageResults, 200, {
    limit: filters.limit,
    nextCursor: hasMore ? pageResults.at(-1)?.id ?? null : null,
    hasMore,
  });
}

export async function updateInquiryStatus(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const { status } = getValidatedData<{ status: "NEW" | "CONTACTED" | "CLOSED" }>(
    request,
    "body",
  );
  const user = request.user;

  if (!user || (user.role !== "AGENT" && user.role !== "ADMIN")) {
    throw new AppError(403, "FORBIDDEN", "Only agents and administrators can update enquiries.");
  }

  const inquiry = await prisma.inquiry.findFirst({
    where: {
      id,
      ...(user.role === "ADMIN"
        ? {}
        : { property: { is: { ownerId: user.id } } }),
    },
    select: { id: true },
  });

  if (!inquiry) {
    throw new AppError(404, "INQUIRY_NOT_FOUND", "Enquiry was not found.");
  }

  const updatedInquiry = await prisma.inquiry.update({
    where: { id },
    data: { status },
    select: {
      id: true,
      propertyId: true,
      status: true,
      updatedAt: true,
    },
  });

  sendSuccess(response, updatedInquiry);
}
