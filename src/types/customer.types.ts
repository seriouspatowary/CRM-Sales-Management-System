import { CustomerStatus } from "../constants/customer.constants.js";
import { LeadStatus } from "../constants/lead.constants.js";
import { DealStage } from "../constants/deal.constants.js";
import type { PaginationMeta } from "../utils/api-response.js";

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
}

export interface CustomerLead {
  id: string;
  name: string;
  status: LeadStatus;
}

export interface CustomerDeal {
  id: string;
  name: string;
  value: string;
  stage: DealStage;
  probability: number;
  expectedClosingDate: Date;
}

export interface CustomerResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  status: CustomerStatus;

  leadId: string | null;

  assignedTo: string;
  assignedUser: CustomerUser;

  createdBy: string;
  createdByUser: CustomerUser;

  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerDetailsResponse extends CustomerResponse {
  originalLead: CustomerLead | null;
  deals: CustomerDeal[];
}

export interface CustomerListResult {
  customers: CustomerResponse[];
  pagination: PaginationMeta;
}