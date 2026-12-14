import bcrypt from "bcrypt";

import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";

import { AppError } from "../utils/app-error.js";
import { generateAccessToken } from "../utils/jwt.js";

import {
  generateRefreshToken,
  hashRefreshToken,
  generateTokenFamilyId,
  getRefreshTokenExpiry,
} from "../utils/refresh-token.js";

import { getUserAccess } from "./rbac.service.js";

import type { LoginInput } from "../validators/auth.validator.js";
import type { AuthenticatedUser, LoginResult } from "../types/auth.types.js";
import {
  isValidRefreshTokenFormat,
} from "../utils/refresh-token.js";

import type {
  RefreshResult,
} from "../types/auth.types.js";
import mongoose from "mongoose";

export async function login(
  input: LoginInput
): Promise<LoginResult> {

  const { email, password } = input;

  const user = await User.findOne({ email })
    .select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isActive) {
    throw new AppError("Your account is inactive", 403);
  }

  const userId = user._id.toString();

  const { roles, permissions } = await getUserAccess(userId);

  if (roles.length === 0) {
    throw new AppError("No role assigned to this user", 403);
  }

  const familyId = generateTokenFamilyId();

  const accessToken = generateAccessToken({
    userId,
    roles,
    permissions,
    familyId,
  });

  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = getRefreshTokenExpiry();

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt,
    usedAt: null,
    revokedAt: null,
  });

  return {
    user: {
      id: userId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      roles,
      permissions,
    },
    accessToken,
    refreshToken,
    refreshTokenExpiresAt: expiresAt,
  };
}

async function revokeTokenFamily(
  familyId: string
): Promise<void> {

  await RefreshToken.updateMany(
    {
      familyId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    }
  );
}


export async function refresh(
  token: unknown
): Promise<RefreshResult> {

  if (!isValidRefreshTokenFormat(token)) {
    throw new AppError("Invalid refresh token", 401);
  }

  const tokenHash = hashRefreshToken(token);

  const existingToken = await RefreshToken.findOne({
    tokenHash,
  });

  if (!existingToken) {
    throw new AppError("Invalid refresh token", 401);
  }

  if (existingToken.revokedAt) {
    throw new AppError("Session has been revoked", 401);
  }

  if (existingToken.expiresAt.getTime() <= Date.now()) {
    throw new AppError("Refresh token expired", 401);
  }

  if (existingToken.usedAt) {
    await revokeTokenFamily(existingToken.familyId);

    throw new AppError(
      "Refresh token reuse detected. Please login again",
      401
    );
  }

  const user = await User.findById(existingToken.userId);

  if (!user || !user.isActive) {
    await revokeTokenFamily(existingToken.familyId);

    throw new AppError("Account is unavailable", 401);
  }

  const userId = user._id.toString();

  const { roles, permissions } = await getUserAccess(userId);

  if (roles.length === 0) {
    await revokeTokenFamily(existingToken.familyId);

    throw new AppError("No role assigned to this user", 403);
  }

  const newRefreshToken = generateRefreshToken();

  const newTokenHash = hashRefreshToken(newRefreshToken);

  const accessToken = generateAccessToken({
    userId,
    roles,
    permissions,
    familyId: existingToken.familyId,
  });

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {

      const consumedToken =
        await RefreshToken.findOneAndUpdate(
          {
            _id: existingToken._id,
            usedAt: null,
            revokedAt: null,
            expiresAt: { $gt: new Date() },
          },
          {
            $set: {
              usedAt: new Date(),
            },
          },
          {
            new: true,
            session,
          }
        );

      if (!consumedToken) {
        throw new AppError(
          "Refresh token is no longer valid",
          401
        );
      }

      await RefreshToken.create(
        [
          {
            userId: user._id,
            tokenHash: newTokenHash,
            familyId: existingToken.familyId,
            expiresAt: existingToken.expiresAt,
            usedAt: null,
            revokedAt: null,
          },
        ],
        { session }
      );
    });

  } catch (error) {

    // Check whether another request consumed the token.
    const latestToken = await RefreshToken.findById(
      existingToken._id
    );

    if (latestToken?.usedAt) {
      await revokeTokenFamily(existingToken.familyId);

      throw new AppError(
        "Refresh token reuse detected. Please login again",
        401
      );
    }

    throw error;

  } finally {
    await session.endSession();
  }

  return {
    accessToken,
    refreshToken: newRefreshToken,
    refreshTokenExpiresAt: existingToken.expiresAt,
  };
}


export async function logout(
  token: unknown
): Promise<void> {

  if (!isValidRefreshTokenFormat(token)) {
    return;
  }

  const tokenHash = hashRefreshToken(token);

  const existingToken = await RefreshToken.findOne({
    tokenHash,
  })
    .select("familyId")
    .lean();

  if (!existingToken) {
    return;
  }

  await revokeTokenFamily(existingToken.familyId);
}


export async function getMe(
  userId: string
): Promise<AuthenticatedUser> {

  const user = await User.findById(userId)
    .select("name email phone isActive")
    .lean();

  if (!user || !user.isActive) {
    throw new AppError("Account is unavailable", 401);
  }

  const { roles, permissions } = await getUserAccess(userId);

  if (roles.length === 0) {
    throw new AppError("No role assigned to this user", 403);
  }
  ////gg

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    roles,
    permissions,
  };
}