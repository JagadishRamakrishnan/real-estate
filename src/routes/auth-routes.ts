import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  currentUser,
  login,
  logout,
  refresh,
  register,
  updateCurrentUser,
} from "../controllers/auth-controller.ts";
import { authenticate, requireClientOrigin } from "../middlewares/authenticate.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { validate } from "../middlewares/validate.ts";
import { loginSchema, profileSchema, registerSchema } from "../schemas/auth-schemas.ts";

const router = Router();
const credentialsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  "/register",
  credentialsLimiter,
  validate("body", registerSchema),
  asyncHandler(register),
);
router.post(
  "/login",
  credentialsLimiter,
  validate("body", loginSchema),
  asyncHandler(login),
);
router.post(
  "/refresh",
  requireClientOrigin,
  asyncHandler(refresh),
);
router.post(
  "/logout",
  requireClientOrigin,
  asyncHandler(logout),
);
router.get("/me", authenticate, asyncHandler(currentUser));
router.patch(
  "/me",
  authenticate,
  validate("body", profileSchema),
  asyncHandler(updateCurrentUser),
);

export default router;
