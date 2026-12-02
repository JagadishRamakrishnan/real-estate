import type { Request, Response } from "express";
import { sendSuccess } from "../lib/api-response.ts";
import { prisma } from "../lib/prisma.ts";

export async function healthCheck(_request: Request, response: Response) {
  await prisma.$queryRaw`SELECT 1`;
  sendSuccess(response, {
    status: "ok",
    database: "connected",
    timestamp: new Date().toISOString(),
  });
}
