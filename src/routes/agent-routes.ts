import { Router } from "express";
import {
  createAgent,
  deleteAgent,
  listAgents,
  updateAgent,
} from "../controllers/agent-controller.ts";
import { asyncHandler } from "../lib/async-handler.ts";
import { authenticate, authorize } from "../middlewares/authenticate.ts";
import { validate } from "../middlewares/validate.ts";
import {
  agentIdParamsSchema,
  createAgentSchema,
  updateAgentSchema,
} from "../schemas/agent-schemas.ts";

const router = Router();

router.use(authenticate, authorize("ADMIN"));
router.get("/", asyncHandler(listAgents));
router.post("/", validate("body", createAgentSchema), asyncHandler(createAgent));
router.patch(
  "/:id",
  validate("params", agentIdParamsSchema),
  validate("body", updateAgentSchema),
  asyncHandler(updateAgent),
);
router.delete(
  "/:id",
  validate("params", agentIdParamsSchema),
  asyncHandler(deleteAgent),
);

export default router;
