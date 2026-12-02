import { Router } from "express";
import { asyncHandler } from "../lib/async-handler.ts";
import {
  addWishlistItem,
  listWishlist,
  removeWishlistItem,
} from "../controllers/wishlist-controller.ts";
import { authenticate } from "../middlewares/authenticate.ts";
import { validate } from "../middlewares/validate.ts";
import { z } from "zod";

const router = Router();
const propertyParamsSchema = z.object({ propertyId: z.uuid() });

router.use(authenticate);
router.get("/", asyncHandler(listWishlist));
router.post(
  "/:propertyId",
  validate("params", propertyParamsSchema),
  asyncHandler(addWishlistItem),
);
router.delete(
  "/:propertyId",
  validate("params", propertyParamsSchema),
  asyncHandler(removeWishlistItem),
);

export default router;
