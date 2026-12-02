import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createContactMessage,
  listContactMessages,
} from "../controllers/contact-message-controller.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { validate } from "../middlewares/validate.ts";
import {
  contactMessageListQuerySchema,
  createContactMessageSchema,
} from "../schemas/contact-message-schemas.ts";

const router = Router();
const contactMessageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  "/",
  contactMessageLimiter,
  validate("body", createContactMessageSchema),
  asyncHandler(createContactMessage),
);
router.get(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate("query", contactMessageListQuerySchema),
  asyncHandler(listContactMessages),
);

export default router;
