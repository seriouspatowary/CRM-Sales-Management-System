import { DealStage } from "../constants/deal.constants.js";
import { LeadStatus } from "../constants/lead.constants.js";
import { CustomerStatus } from "../constants/customer.constants.js";

import type { PaginationMeta } from "../utils/api-response.js";

export type DealStatus = "OPEN" | "WON" | "LOST";

export interface DealUser {
  id: string;
  name: string;
  email: string;
}

export interface DealCustomer {
  id: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
}

export interface DealLead {
  id: string;
  name: string;
  status: LeadStatus;
}

export interface DealResponse {
  id: string;
  name: string;

  customerId: string;
  leadId: string | null;

  assignedTo: string;
  assignedUser: DealUser;

  value: string;
  probability: number;
  expectedRevenue: string;

  expectedClosingDate: Date;

  stage: DealStage;
  status: DealStatus;

  description: string;
  lostReason: string | null;
  closedAt: Date | null;

  createdBy: string;
  createdByUser: DealUser;

  createdAt: Date;
  updatedAt: Date;
}

export interface DealDetailsResponse extends DealResponse {
  customer: DealCustomer | null;
  originalLead: DealLead | null;
}

export interface DealListResult {
  deals: DealResponse[];
  pagination: PaginationMeta;
}