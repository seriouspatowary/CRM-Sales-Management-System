import {
  TimelineAction,
  TimelineEntityType,
} from "../constants/timeline.constants.js";

import type {
  PaginationMeta,
} from "../utils/api-response.js";

export interface TimelineUser {
  id: string;
  name: string;
  email: string;
}

export interface TimelineResponse {
  id: string;
  action: TimelineAction;
  entityType: TimelineEntityType;
  entityId: string;

  performedBy: string;
  performedByUser: TimelineUser | null;

  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;

  createdAt: Date;
}

export interface TimelineListResult {
  timeline: TimelineResponse[];
  pagination: PaginationMeta;
}