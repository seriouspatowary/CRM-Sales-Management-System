import { Router } from "express";

import * as authController from "../controllers/auth.controller.js";

import { authenticate } from "../middlewares/authenticate.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";

import {
  loginLimiter,
  refreshLimiter,
} from "../middlewares/rate-limit.middleware.js";

import { loginSchema } from "../validators/auth.validator.js";

const router = Router();

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post(
  "/login",
  loginLimiter,
  validate({ body: loginSchema }),
  authController.login
);

router.post(
  "/refresh",
  refreshLimiter,
  authController.refresh
);

router.post(
  "/logout",
  authController.logout
);

router.get(
  "/me",
  authenticate,
  authController.getMe
);

export default router;