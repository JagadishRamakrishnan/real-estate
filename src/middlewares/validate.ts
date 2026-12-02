import type { Request, RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../lib/app-error.ts";

type ValidationTarget = keyof NonNullable<Request["validatedData"]>;

export function validate(
  target: ValidationTarget,
  schema: ZodType,
): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request[target]);

    if (!result.success) {
      next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Request validation failed.",
          result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        ),
      );
      return;
    }

    request.validatedData = {
      ...request.validatedData,
      [target]: result.data,
    };
    next();
  };
}

export function getValidatedData<T>(
  request: Request,
  target: ValidationTarget,
): T {
  const data = request.validatedData?.[target];

  if (data === undefined) {
    throw new AppError(
      500,
      "VALIDATION_MISSING",
      "Validated request data was not available.",
    );
  }

  return data as T;
}
