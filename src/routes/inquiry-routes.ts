import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  listInquiries,
  submitInquiry,
  updateInquiryStatus,
} from "../controllers/inquiry-controller.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { validate } from "../middlewares/validate.ts";
import {
  inquiryIdParamsSchema,
  inquiryListQuerySchema,
  inquiryStatusSchema,
  submitInquiryParamsSchema,
  submitInquirySchema,
} from "../schemas/inquiry-schemas.ts";

const router = Router();
const inquirySubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  "/properties/:propertyId/inquiries",
  inquirySubmissionLimiter,
  validate("params", submitInquiryParamsSchema),
  validate("body", submitInquirySchema),
  asyncHandler(submitInquiry),
);
router.get(
  "/inquiries",
  authenticate,
  authorize("AGENT", "ADMIN"),
  validate("query", inquiryListQuerySchema),
  asyncHandler(listInquiries),
);
router.patch(
  "/inquiries/:id/status",
  authenticate,
  authorize("AGENT", "ADMIN"),
  validate("params", inquiryIdParamsSchema),
  validate("body", inquiryStatusSchema),
  asyncHandler(updateInquiryStatus),
);

export default router;
