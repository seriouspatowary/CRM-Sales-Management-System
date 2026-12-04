import { Router } from "express";

import * as customerController from "../controllers/customer.controller.js";

import { PermissionName } from "../constants/permission.constants.js";

import { idParamsSchema } from "../validators/common.validator.js";

import {
  createCustomerSchema,
  getCustomersQuerySchema,
  updateCustomerSchema,
} from "../validators/customer.validator.js";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorizePermissions(PermissionName.CUSTOMERS_CREATE),
  validate({ body: createCustomerSchema }),
  customerController.createCustomer
);

router.get(
  "/",
  authorizePermissions(PermissionName.CUSTOMERS_READ),
  validate({ query: getCustomersQuerySchema }),
  customerController.getCustomers
);

router.get(
  "/:id",
  authorizePermissions(PermissionName.CUSTOMERS_READ),
  validate({ params: idParamsSchema }),
  customerController.getCustomerById
);

router.patch(
  "/:id",
  authorizePermissions(PermissionName.CUSTOMERS_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateCustomerSchema,
  }),
  customerController.updateCustomer
);

router.delete(
  "/:id",
  authorizePermissions(PermissionName.CUSTOMERS_DELETE),
  validate({ params: idParamsSchema }),
  customerController.deleteCustomer
);

export default router;

