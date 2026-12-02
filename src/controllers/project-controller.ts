import { Prisma } from "@prisma/client";
import type { Request, Response } from "express";
import { AppError } from "../lib/app-error.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type {
  CreateProjectInput,
  ProjectListQuery,
  UpdateProjectInput,
} from "../schemas/project-schemas.ts";

export async function listProjects(request: Request, response: Response) {
  const filters = getValidatedData<ProjectListQuery>(request, "query");
  const where: Prisma.ProjectWhereInput = {};

  if (filters.cursor) {
    const cursor = await prisma.project.findUnique({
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

  const results = await prisma.project.findMany({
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

export async function createProject(request: Request, response: Response) {
  const input = getValidatedData<CreateProjectInput>(request, "body");
  const project = await prisma.project.create({ data: input });

  sendSuccess(response, project, 201);
}

export async function updateProject(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const input = getValidatedData<UpdateProjectInput>(request, "body");
  const existingProject = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existingProject) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project was not found.");
  }

  const project = await prisma.project.update({
    where: { id },
    data: {
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.place === undefined ? {} : { place: input.place }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.type === undefined ? {} : { type: input.type }),
      ...(input.image === undefined ? {} : { image: input.image }),
    },
  });

  sendSuccess(response, project);
}

export async function deleteProject(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const result = await prisma.project.deleteMany({ where: { id } });

  if (result.count === 0) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project was not found.");
  }

  sendSuccess(response, { id, deleted: true });
}
