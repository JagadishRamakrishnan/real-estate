import { Router } from "express";
import {
  createProperty,
  deleteProperty,
  getProperty,
  getSimilarProperties,
  listManagedProperties,
  listProperties,
  updateProperty,
} from "../controllers/property-controller.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { validate } from "../middlewares/validate.ts";
import {
  createPropertySchema,
  managedPropertySearchSchema,
  propertyIdParamsSchema,
  propertySearchSchema,
  updatePropertySchema,
} from "../schemas/property-schemas.ts";

const router = Router();

router.get(
  "/manage",
  authenticate,
  authorize("AGENT", "ADMIN"),
  validate("query", managedPropertySearchSchema),
  asyncHandler(listManagedProperties),
);
router.get(
  "/",
  validate("query", propertySearchSchema),
  asyncHandler(listProperties),
);
router.get(
  "/search",
  validate("query", propertySearchSchema),
  asyncHandler(listProperties),
);
router.get(
  "/:id/similar",
  validate("params", propertyIdParamsSchema),
  asyncHandler(getSimilarProperties),
);
router.get(
  "/:id",
  validate("params", propertyIdParamsSchema),
  asyncHandler(getProperty),
);
router.post(
  "/",
  authenticate,
  authorize("AGENT", "ADMIN"),
  validate("body", createPropertySchema),
  asyncHandler(createProperty),
);
router.patch(
  "/:id",
  authenticate,
  authorize("AGENT", "ADMIN"),
  validate("params", propertyIdParamsSchema),
  validate("body", updatePropertySchema),
  asyncHandler(updateProperty),
);
router.delete(
  "/:id",
  authenticate,
  authorize("AGENT", "ADMIN"),
  validate("params", propertyIdParamsSchema),
  asyncHandler(deleteProperty),
);

export default router;
