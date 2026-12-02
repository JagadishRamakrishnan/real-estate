import type { UserRole } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  role: UserRole;
}

export type ValidatedRequestData = {
  body?: unknown;
  query?: unknown;
  params?: unknown;
};
