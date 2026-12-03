
import { User } from "../models/user.model.js";
import { Role } from "../models/role.model.js";
import { Permission } from "../models/permission.model.js";
import { UserRole } from "../models/user-role.model.js";
import { RolePermission } from "../models/role-permission.model.js";

import { seedRBAC } from "./rbac.seed.js";
import { seedAdmin } from "./admin.seed.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";

async function seed(): Promise<void> {
  try {
    await connectDatabase();

    console.log("Initializing database indexes...");

    await Promise.all([
      User.createIndexes(),
      Role.createIndexes(),
      Permission.createIndexes(),
      UserRole.createIndexes(),
      RolePermission.createIndexes(),
    ]);

    console.log("Database indexes initialized");

    await seedRBAC();
    await seedAdmin();

    console.log("Database seeding completed successfully");
  } catch (error) {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

seed();