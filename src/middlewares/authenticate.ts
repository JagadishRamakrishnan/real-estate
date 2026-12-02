import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.ts";
import { AppError } from "../lib/app-error.ts";
import type { AuthenticatedUser } from "../types/auth.ts";

const tokenAudience = "real-estate-web";
const tokenIssuer = "real-estate-listing-api";

export const authenticate: RequestHandler = (request, _response, next) => {
  const authorization = request.header("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    next(
      new AppError(401, "AUTHENTICATION_REQUIRED", "A bearer access token is required."),
    );
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      audience: tokenAudience,
      issuer: tokenIssuer,
    });

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "USER" && payload.role !== "AGENT" && payload.role !== "ADMIN")
    ) {
      throw new AppError(401, "INVALID_ACCESS_TOKEN", "The access token is invalid.");
    }

    request.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    next(new AppError(401, "INVALID_ACCESS_TOKEN", "The access token is invalid or expired."));
  }
};

export function authorize(...allowedRoles: AuthenticatedUser["role"][]): RequestHandler {
  return (request, _response, next) => {
    if (!request.user) {
      next(
        new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required."),
      );
      return;
    }

    if (!allowedRoles.includes(request.user.role)) {
      next(new AppError(403, "FORBIDDEN", "You do not have permission to perform this action."));
      return;
    }

    next();
  };
}

export const requireClientOrigin: RequestHandler = (request, _response, next) => {
  const origin = request.get("origin");

  if (
    origin &&
    origin !== env.CLIENT_URL &&
    origin !== env.DASHBOARD_URL
  ) {
    next(new AppError(403, "INVALID_ORIGIN", "This origin is not allowed."));
    return;
  }

  next();
};

export type AccessTokenPayload = JwtPayload & {
  email: string;
  name: string;
  role: AuthenticatedUser["role"];
};
