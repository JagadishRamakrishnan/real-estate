import { Router } from "express";
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "../controllers/project-controller.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { validate } from "../middlewares/validate.ts";
import {
  createProjectSchema,
  projectIdParamsSchema,
  projectListQuerySchema,
  updateProjectSchema,
} from "../schemas/project-schemas.ts";

const router = Router();

router.get("/", validate("query", projectListQuerySchema), asyncHandler(listProjects));
router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  validate("body", createProjectSchema),
  asyncHandler(createProject),
);
router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate("params", projectIdParamsSchema),
  validate("body", updateProjectSchema),
  asyncHandler(updateProject),
);
router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  validate("params", projectIdParamsSchema),
  asyncHandler(deleteProject),
);

export default router;
