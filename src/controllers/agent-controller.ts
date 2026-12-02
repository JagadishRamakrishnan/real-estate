import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { AppError } from "../lib/app-error.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type {
  CreateAgentInput,
  UpdateAgentInput,
} from "../schemas/agent-schemas.ts";

const passwordCost = 12;

function throwAgentEmailConflict(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "This email is already in use.");
  }

  throw error;
}

export async function listAgents(_request: Request, response: Response) {
  const agents = await prisma.user.findMany({
    where: { role: "AGENT" },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      createdAt: true,
      _count: { select: { properties: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  sendSuccess(response, agents);
}

export async function createAgent(request: Request, response: Response) {
  const input = getValidatedData<CreateAgentInput>(request, "body");
  const passwordHash = await bcrypt.hash(input.password, passwordCost);

  try {
    const agent = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: "AGENT",
        ...(input.phone ? { phone: input.phone } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { properties: true } },
      },
    });

    sendSuccess(response, agent, 201);
  } catch (error) {
    throwAgentEmailConflict(error);
  }
}

export async function updateAgent(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const input = getValidatedData<UpdateAgentInput>(request, "body");
  const existingAgent = await prisma.user.findFirst({
    where: { id, role: "AGENT" },
    select: { id: true },
  });

  if (!existingAgent) {
    throw new AppError(404, "AGENT_NOT_FOUND", "Agent was not found.");
  }

  try {
    const agent = await prisma.user.update({
      where: { id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.email === undefined ? {} : { email: input.email }),
        ...(input.phone === undefined ? {} : { phone: input.phone || null }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { properties: true } },
      },
    });

    sendSuccess(response, agent);
  } catch (error) {
    throwAgentEmailConflict(error);
  }
}

export async function deleteAgent(request: Request, response: Response) {
  const { id } = getValidatedData<{ id: string }>(request, "params");
  const result = await prisma.user.deleteMany({
    where: { id, role: "AGENT" },
  });

  if (result.count === 0) {
    throw new AppError(404, "AGENT_NOT_FOUND", "Agent was not found.");
  }

  sendSuccess(response, { id, deleted: true });
}
