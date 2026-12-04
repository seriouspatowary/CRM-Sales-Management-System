import type { LeadStatus } from "../constants/lead.constants.js";

export interface LeadConversionResult {
  leadId: string;
  customerId: string;
  dealId: string;
  status: LeadStatus;
  convertedAt: Date;
}