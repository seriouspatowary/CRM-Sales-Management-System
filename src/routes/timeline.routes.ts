import { Router } from "express";

import * as timelineController from "../controllers/timeline.controller.js";



import { PermissionName } from "../constants/permission.constants.js";

import {
  timelineParamsSchema,
  getTimelineQuerySchema,
} from "../validators/timeline.validator.js";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

router.use(authenticate);

router.get(
  "/:entityType/:entityId",
  authorizePermissions(PermissionName.TIMELINE_READ),
  validate({
    params: timelineParamsSchema,
    query: getTimelineQuerySchema,
  }),
  timelineController.getTimeline
);

export default router;