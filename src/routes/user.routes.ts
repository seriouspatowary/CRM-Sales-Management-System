import { Router } from "express";

import * as userController from "../controllers/user.controller.js";

import { authenticate } from "../middlewares/authenticate.middleware.js";
import { authorizePermissions } from "../middlewares/authorize.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import { PermissionName } from "../constants/permission.constants.js";

import { idParamsSchema } from "../validators/common.validator.js";

import {
  createUserSchema,
  getUsersQuerySchema,
  updateUserSchema,
  updateUserStatusSchema,
} from "../validators/user.validator.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorizePermissions(
    PermissionName.USERS_CREATE,
    PermissionName.ROLES_MANAGE
  ),
  validate({ body: createUserSchema }),
  userController.createUser
);

router.get(
  "/",
  authorizePermissions(PermissionName.USERS_READ),
  validate({ query: getUsersQuerySchema }),
  userController.getUsers
);

router.get(
  "/:id",
  authorizePermissions(PermissionName.USERS_READ),
  validate({ params: idParamsSchema }),
  userController.getUserById
);

router.patch(
  "/:id",
  authorizePermissions(PermissionName.USERS_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateUserSchema,
  }),
  userController.updateUser
);

router.patch(
  "/:id/status",
  authorizePermissions(PermissionName.USERS_UPDATE),
  validate({
    params: idParamsSchema,
    body: updateUserStatusSchema,
  }),
  userController.updateUserStatus
);

router.delete(
  "/:id",
  authorizePermissions(PermissionName.USERS_DELETE),
  validate({ params: idParamsSchema }),
  userController.deleteUser
);

export default router;