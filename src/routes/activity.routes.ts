import { Router } from "express";

import * as activityController from "../controllers/activity.controller.js";


import { PermissionName } from "../constants/permission.constants.js";

import { idParamsSchema } from "../validators/common.validator.js";

import {
  createActivitySchema,
  updateActivitySchema,
  getActivitiesQuerySchema,
} from "../validators/activity.validator.js";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorizePermissions(PermissionName.ACTIVITIES_CREATE),
  validate({ body: createActivitySchema }),
  activityController.createActivity
);

router.get(
  "/",
  authorizePermissions(PermissionName.ACTIVITIES_READ),
  validate({ query: getActivitiesQuerySchema }),
  activityController.getActivities
);

router.get(
  "/:id",
  authorizePermissions(PermissionName.ACTIVITIES_READ),
  validate({ params: idParamsSchema }),
  activityController.getActivityById
);

router.patch(
  "/:id",
  authorizePermissions(PermissionName.ACTIVITIES_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateActivitySchema,
  }),
  activityController.updateActivity
);

router.patch(
  "/:id/complete",
  authorizePermissions(PermissionName.ACTIVITIES_COMPLETE),
  validate({ params: idParamsSchema }),
  activityController.completeActivity
);

router.delete(
  "/:id",
  authorizePermissions(PermissionName.ACTIVITIES_DELETE),
  validate({ params: idParamsSchema }),
  activityController.deleteActivity
);

export default router;