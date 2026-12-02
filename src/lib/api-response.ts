import type { Response } from "express";

export interface PaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export function sendSuccess<T>(
  response: Response,
  data: T,
  statusCode = 200,
  meta?: PaginationMeta,
) {
  response.status(statusCode).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  });
}
