import { Router } from "express";

import * as reportController from "../controllers/report.controller.js";



import { PermissionName } from "../constants/permission.constants.js";

import {
  getReportQuerySchema,
  getTeamPerformanceQuerySchema,
} from "../validators/report.validator.js";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

router.use(authenticate);

router.get(
  "/dashboard",
  authorizePermissions(PermissionName.REPORTS_READ),
  validate({
    query: getReportQuerySchema,
  }),
  reportController.getDashboard
);

router.get(
  "/pipeline",
  authorizePermissions(PermissionName.REPORTS_READ),
  validate({
    query: getReportQuerySchema,
  }),
  reportController.getPipeline
);

router.get(
  "/team-performance",
  authorizePermissions(PermissionName.REPORTS_READ),
  validate({
    query: getTeamPerformanceQuerySchema,
  }),
  reportController.getTeamPerformance
);

export default router;