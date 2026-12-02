import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createHeroContent,
  deleteHeroContent,
  listManagedHeroContent,
  listPublicHeroContent,
  updateHeroContent,
} from "../controllers/hero-content-controller.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { imageUpload } from "../middlewares/image-upload.ts";
import { validate } from "../middlewares/validate.ts";
import {
  createHeroContentSchema,
  heroContentIdParamsSchema,
  heroPageParamsSchema,
  updateHeroContentSchema,
} from "../schemas/hero-content-schemas.ts";

const router = Router();
const heroImageMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get(
  "/manage",
  authenticate,
  authorize("ADMIN"),
  asyncHandler(listManagedHeroContent),
);
router.get(
  "/:page",
  validate("params", heroPageParamsSchema),
  asyncHandler(listPublicHeroContent),
);
router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  heroImageMutationLimiter,
  imageUpload.single("image"),
  validate("body", createHeroContentSchema),
  asyncHandler(createHeroContent),
);
router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  heroImageMutationLimiter,
  validate("params", heroContentIdParamsSchema),
  imageUpload.single("image"),
  validate("body", updateHeroContentSchema),
  asyncHandler(updateHeroContent),
);
router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate("params", heroContentIdParamsSchema),
  asyncHandler(deleteHeroContent),
);

export default router;
