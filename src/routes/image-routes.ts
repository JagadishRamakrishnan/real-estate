import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  deletePropertyImage,
  uploadPropertyImages,
} from "../controllers/image-controller.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { imageUpload } from "../middlewares/image-upload.ts";
import { validate } from "../middlewares/validate.ts";
import {
  imageIdParamsSchema,
  propertyIdParamsSchema,
} from "../schemas/property-schemas.ts";

const router = Router();
const imageMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  "/:id/images",
  authenticate,
  authorize("AGENT", "ADMIN"),
  imageMutationLimiter,
  validate("params", propertyIdParamsSchema),
  imageUpload.array("images"),
  asyncHandler(uploadPropertyImages),
);
router.delete(
  "/:id/images/:imageId",
  authenticate,
  authorize("AGENT", "ADMIN"),
  imageMutationLimiter,
  validate("params", imageIdParamsSchema),
  asyncHandler(deletePropertyImage),
);

export default router;
