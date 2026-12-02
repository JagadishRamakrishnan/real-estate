import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { MulterError } from "multer";
import { AppError } from "../lib/app-error.ts";

function getRequestBodyErrorType(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    typeof error.type === "string"
  ) {
    return error.type;
  }

  return undefined;
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = "An unexpected error occurred.";
  let details: unknown;
  const requestBodyErrorType = getRequestBodyErrorType(error);

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (requestBodyErrorType === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Request body contains invalid JSON.";
  } else if (requestBodyErrorType === "entity.too.large") {
    statusCode = 413;
    code = "REQUEST_BODY_TOO_LARGE";
    message = "Request body exceeds the allowed size.";
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      statusCode = 409;
      code = "RESOURCE_CONFLICT";
      message = "A record with the provided unique value already exists.";
    } else if (error.code === "P2025") {
      statusCode = 404;
      code = "RESOURCE_NOT_FOUND";
      message = "The requested record was not found.";
    } else if (error.code === "P2003") {
      statusCode = 400;
      code = "INVALID_RELATION";
      message = "A related record does not exist.";
    }
  } else if (error instanceof MulterError) {
    statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    code = error.code;
    message =
      error.code === "LIMIT_FILE_SIZE"
        ? "An uploaded image exceeds the allowed size."
        : "The uploaded files do not meet the upload limits.";
  } else if (process.env.NODE_ENV !== "production" && error instanceof Error) {
    message = error.message;
  }

  if (statusCode >= 500) {
    console.error(error);
  }

  response.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    },
  });
};
