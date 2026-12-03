import type {
  LeadSource,
  LeadStatus,
  LeadPriority,
} from "../constants/lead.constants.js";

import type { PaginationMeta } from "../utils/api-response.js";


export interface LeadUser {
  id: string;
  name: string;
  email: string;
}


export interface LeadResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority;

  assignedTo: string | null;
  assignedUser: LeadUser | null;

  description: string;

  createdBy: string;
  createdByUser: LeadUser;

  convertedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}


export interface LeadListResult {
  leads: LeadResponse[];
  pagination: PaginationMeta;
}