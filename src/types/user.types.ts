import type { PaginationMeta } from "../utils/api-response.js";

export interface UserManager {
  id: string;
  name: string;
  email: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  roles: string[];
  managerId: string | null;
  manager: UserManager | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserListResult {
  users: UserResponse[];
  pagination: PaginationMeta;
}