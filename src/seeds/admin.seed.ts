import bcrypt from "bcrypt";

import { env } from "../config/env.js";
import { User } from "../models/user.model.js";
import { Role } from "../models/role.model.js";
import { UserRole } from "../models/user-role.model.js";
import { RoleName } from "../constants/role.constants.js";

export async function seedAdmin(): Promise<void> {
  const {
    ADMIN_NAME,
    ADMIN_EMAIL,
    ADMIN_PHONE,
    ADMIN_PASSWORD,
  } = env;

  if (
    !ADMIN_NAME ||
    !ADMIN_EMAIL ||
    !ADMIN_PHONE ||
    !ADMIN_PASSWORD
  ) {
    throw new Error("Admin seed credentials are missing");
  }

  if (Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72) {
    throw new Error("Admin password exceeds bcrypt's 72-byte limit");
  }

  const adminRole = await Role.findOne({
    name: RoleName.ADMIN,
  });

  if (!adminRole) {
    throw new Error("ADMIN role not found. Run RBAC seed first");
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    const existingMapping = await UserRole.exists({
      userId: existingUser._id,
      roleId: adminRole._id,
    });

    if (!existingMapping) {
      throw new Error(
        "Admin email already belongs to a non-admin user"
      );
    }

    console.log("Admin account already exists");
    return;
  }

  const hashedPassword = await bcrypt.hash(
    ADMIN_PASSWORD,
    12
  );

  const session = await User.startSession();

  try {
    await session.withTransaction(async () => {
      const [admin] = await User.create(
        [
          {
            name: ADMIN_NAME,
            email,
            phone: ADMIN_PHONE,
            password: hashedPassword,
            managerId: null,
            isActive: true,
          },
        ],
        { session }
      );

      await UserRole.create(
        [
          {
            userId: admin._id,
            roleId: adminRole._id,
          },
        ],
        { session }
      );
    });

    console.log("Admin account created successfully");
  } finally {
    await session.endSession();
  }
}