import { DealStage } from "../constants/deal.constants.js";

import type {
  PaginationMeta,
} from "../utils/api-response.js";

export interface DashboardResponse {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;

  totalCustomers: number;

  totalDeals: number;
  openDeals: number;
  wonDeals: number;
  lostDeals: number;

  totalRevenue: string;
  expectedRevenue: string;
  conversionRate: number;

  pendingActivities: number;
  overdueActivities: number;
}

export interface PipelineStageResponse {
  stage: DealStage;
  count: number;
  totalValue: string;
  expectedRevenue: string;
}

export interface PipelineResponse {
  stages: PipelineStageResponse[];
  totalDeals: number;
  totalValue: string;
}

export interface TeamMemberPerformance {
  userId: string;
  name: string;
  email: string;

  totalLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;

  totalCustomers: number;

  totalDeals: number;
  openDeals: number;
  wonDeals: number;
  lostDeals: number;

  totalRevenue: string;
  expectedRevenue: string;
  conversionRate: number;

  pendingActivities: number;
  overdueActivities: number;
}

export interface TeamPerformanceResult {
  members: TeamMemberPerformance[];
  pagination: PaginationMeta;
}