import { Router } from "express";

import * as leadController from "../controllers/lead.controller.js";



import { PermissionName } from "../constants/permission.constants.js";

import { idParamsSchema } from "../validators/common.validator.js";

import {
  createLeadSchema,
  getLeadsQuerySchema,
  updateLeadSchema,
  updateLeadStatusSchema,
  assignLeadSchema,
} from "../validators/lead.validator.js";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  convertLeadSchema,
} from "../validators/lead-conversion.validator.js";


const router = Router();

router.use(authenticate);


router.post(
  "/",
  authorizePermissions(PermissionName.LEADS_CREATE),
  validate({ body: createLeadSchema }),
  leadController.createLead
);


router.get(
  "/",
  authorizePermissions(PermissionName.LEADS_READ),
  validate({ query: getLeadsQuerySchema }),
  leadController.getLeads
);


router.get(
  "/:id",
  authorizePermissions(PermissionName.LEADS_READ),
  validate({ params: idParamsSchema }),
  leadController.getLeadById
);


router.patch(
  "/:id",
  authorizePermissions(PermissionName.LEADS_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateLeadSchema,
  }),
  leadController.updateLead
);


router.patch(
  "/:id/status",
  authorizePermissions(PermissionName.LEADS_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateLeadStatusSchema,
  }),
  leadController.updateLeadStatus
);


router.patch(
  "/:id/assign",
  authorizePermissions(PermissionName.LEADS_ASSIGN),
  validate({
    params: idParamsSchema,
    body: assignLeadSchema,
  }),
  leadController.assignLead
);


router.delete(
  "/:id",
  authorizePermissions(PermissionName.LEADS_DELETE),
  validate({ params: idParamsSchema }),
  leadController.deleteLead
);

router.post(
  "/:id/convert",
  authorizePermissions(PermissionName.LEADS_CONVERT),
  validate({
    params: idParamsSchema,
    body: convertLeadSchema,
  }),
  leadController.convertLead
);




export default router;