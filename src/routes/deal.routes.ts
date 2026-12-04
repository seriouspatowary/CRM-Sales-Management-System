import { Router } from "express";

import * as dealController from "../controllers/deal.controller.js";



import { PermissionName } from "../constants/permission.constants.js";

import { idParamsSchema } from "../validators/common.validator.js";

import {
  createDealSchema,
  getDealsQuerySchema,
  updateDealSchema,
  updateDealStageSchema,
  assignDealSchema,
} from "../validators/deal.validator.js";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorizePermissions(PermissionName.DEALS_CREATE),
  validate({ body: createDealSchema }),
  dealController.createDeal
);

router.get(
  "/",
  authorizePermissions(PermissionName.DEALS_READ),
  validate({ query: getDealsQuerySchema }),
  dealController.getDeals
);

router.get(
  "/:id",
  authorizePermissions(PermissionName.DEALS_READ),
  validate({ params: idParamsSchema }),
  dealController.getDealById
);

router.patch(
  "/:id",
  authorizePermissions(PermissionName.DEALS_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateDealSchema,
  }),
  dealController.updateDeal
);

router.patch(
  "/:id/stage",
  authorizePermissions(PermissionName.DEALS_CHANGE_STAGE),
  validate({
    params: idParamsSchema,
    body: updateDealStageSchema,
  }),
  dealController.updateDealStage
);

router.patch(
  "/:id/assign",
  authorizePermissions(PermissionName.DEALS_ASSIGN),
  validate({
    params: idParamsSchema,
    body: assignDealSchema,
  }),
  dealController.assignDeal
);

export default router;