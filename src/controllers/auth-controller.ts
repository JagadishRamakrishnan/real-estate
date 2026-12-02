import { createHash, randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.ts";
import { sendSuccess } from "../lib/api-response.ts";
import { AppError } from "../lib/app-error.ts";
import { prisma } from "../lib/prisma.ts";
import { getValidatedData } from "../middlewares/validate.ts";
import type { LoginInput, ProfileInput, RegisterInput } from "../schemas/auth-schemas.ts";
import type { AuthenticatedUser } from "../types/auth.ts";

const refreshCookieName = "refreshToken";
const tokenIssuer = "real-estate-listing-api";
const tokenAudience = "real-estate-web";
const passwordCost = 12;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function createAccessToken(user: AuthenticatedUser): string {
  return jwt.sign(
    { email: user.email, name: user.name, role: user.role },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: "HS256",
      subject: user.id,
      issuer: tokenIssuer,
      audience: tokenAudience,
      expiresIn: env.JWT_ACCESS_TTL_SECONDS,
    },
  );
}

function createRefreshToken(userId: string) {
  const now = Date.now();
  const expiresAt = new Date(now + env.JWT_REFRESH_TTL_SECONDS * 1000);
  const token = jwt.sign(
    { tokenType: "refresh", jti: randomUUID() },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: "HS256",
      subject: userId,
      issuer: tokenIssuer,
      audience: tokenAudience,
      expiresIn: env.JWT_REFRESH_TTL_SECONDS,
    },
  );

  return { token, tokenHash: hashToken(token), expiresAt };
}

function setRefreshCookie(response: Response, token: string) {
  response.cookie(refreshCookieName, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge: env.JWT_REFRESH_TTL_SECONDS * 1000,
  });
}

function clearRefreshCookie(response: Response) {
  response.clearCookie(refreshCookieName, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/v1/auth",
  });
}

function verifyRefreshToken(token: string): JwtPayload & { tokenType: "refresh" } {
  try {
    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      algorithms: ["HS256"],
      audience: tokenAudience,
      issuer: tokenIssuer,
    });

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      payload.tokenType !== "refresh"
    ) {
      throw new AppError(401, "INVALID_REFRESH_TOKEN", "The refresh token is invalid.");
    }

    return payload as JwtPayload & { tokenType: "refresh" };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(401, "INVALID_REFRESH_TOKEN", "The refresh token is invalid or expired.");
  }
}

function publicUser(user: AuthenticatedUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone ?? null,
    role: user.role,
  };
}

async function createSession(user: AuthenticatedUser, response: Response) {
  const refresh = createRefreshToken(user.id);
  await prisma.refreshToken.create({
    data: {
      tokenHash: refresh.tokenHash,
      userId: user.id,
      expiresAt: refresh.expiresAt,
    },
  });

  setRefreshCookie(response, refresh.token);
  return {
    accessToken: createAccessToken(user),
    user: publicUser(user),
  };
}

export async function register(request: Request, response: Response) {
  const input = getValidatedData<RegisterInput>(request, "body");
  const passwordHash = await bcrypt.hash(input.password, passwordCost);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      ...(input.phone ? { phone: input.phone } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
    },
  });

  const session = await createSession(user, response);
  sendSuccess(response, session, 201);
}

export async function login(request: Request, response: Response) {
  const input = getValidatedData<LoginInput>(request, "body");
  const userRecord = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      passwordHash: true,
    },
  });

  const passwordMatches = userRecord
    ? await bcrypt.compare(input.password, userRecord.passwordHash)
    : false;

  if (!userRecord || !passwordMatches) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  const { passwordHash: _passwordHash, ...user } = userRecord;
  const session = await createSession(user, response);
  sendSuccess(response, session);
}

export async function refresh(request: Request, response: Response) {
  const token: unknown = request.cookies?.[refreshCookieName];

  if (typeof token !== "string" || token.length === 0) {
    throw new AppError(401, "REFRESH_TOKEN_REQUIRED", "A refresh token is required.");
  }

  const payload = verifyRefreshToken(token);
  const tokenHash = hashToken(token);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: { id: true, email: true, name: true, phone: true, role: true },
      },
    },
  });

  if (!storedToken || storedToken.userId !== payload.sub) {
    throw new AppError(401, "INVALID_REFRESH_TOKEN", "The refresh token is not recognized.");
  }

  if (storedToken.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: storedToken.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    clearRefreshCookie(response);
    throw new AppError(401, "REFRESH_TOKEN_REUSED", "This refresh token has already been used.");
  }

  const now = new Date();
  if (storedToken.expiresAt <= now) {
    await prisma.refreshToken.updateMany({
      where: { id: storedToken.id, revokedAt: null },
      data: { revokedAt: now },
    });
    clearRefreshCookie(response);
    throw new AppError(401, "REFRESH_TOKEN_EXPIRED", "The refresh token has expired.");
  }

  const nextRefresh = createRefreshToken(storedToken.userId);
  await prisma.$transaction(async (transaction) => {
    const revoked = await transaction.refreshToken.updateMany({
      where: {
        id: storedToken.id,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { revokedAt: now },
    });

    if (revoked.count !== 1) {
      throw new AppError(401, "REFRESH_TOKEN_REUSED", "This refresh token has already been used.");
    }

    await transaction.refreshToken.create({
      data: {
        tokenHash: nextRefresh.tokenHash,
        userId: storedToken.userId,
        expiresAt: nextRefresh.expiresAt,
      },
    });
  });

  setRefreshCookie(response, nextRefresh.token);
  sendSuccess(response, {
    accessToken: createAccessToken(storedToken.user),
    user: publicUser(storedToken.user),
  });
}

export async function logout(request: Request, response: Response) {
  const token: unknown = request.cookies?.[refreshCookieName];

  if (typeof token === "string" && token.length > 0) {
    await prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashToken(token),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  clearRefreshCookie(response);
  sendSuccess(response, { loggedOut: true });
}

export async function currentUser(request: Request, response: Response) {
  if (!request.user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
    select: { id: true, email: true, name: true, phone: true, role: true },
  });

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "The user account was not found.");
  }

  sendSuccess(response, { user: publicUser(user) });
}

export async function updateCurrentUser(request: Request, response: Response) {
  if (!request.user) {
    throw new AppError(401, "AUTHENTICATION_REQUIRED", "Authentication is required.");
  }

  const input = getValidatedData<ProfileInput>(request, "body");
  const user = await prisma.user.update({
    where: { id: request.user.id },
    data: {
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.phone === undefined ? {} : { phone: input.phone || null }),
    },
    select: { id: true, email: true, name: true, phone: true, role: true },
  });

  sendSuccess(response, { user: publicUser(user) });
}
