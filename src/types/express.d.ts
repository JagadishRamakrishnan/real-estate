import type { AuthenticatedUser, ValidatedRequestData } from "./auth.ts";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      validatedData?: ValidatedRequestData;
    }
  }
}

export {};
