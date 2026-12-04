import {
  ActivityType,
  ActivityEntityType,
  ActivityDisplayStatus,
} from "../constants/activity.constants.js";

import type { PaginationMeta } from "../utils/api-response.js";

export interface ActivityUser {
  id: string;
  name: string;
  email: string;
}

export interface ActivityRelatedEntity {
  id: string;
  name: string;
  type: ActivityEntityType;
}

export interface ActivityResponse {
  id: string;
  type: ActivityType;
  title: string;
  description: string;

  assignedTo: string;
  assignedUser: ActivityUser;

  relatedEntityType: ActivityEntityType;
  relatedEntityId: string;

  dueDate: Date | null;
  status: ActivityDisplayStatus;

  createdBy: string;
  createdByUser: ActivityUser;

  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActivityDetailsResponse
  extends ActivityResponse {
  relatedEntity: ActivityRelatedEntity | null;
}

export interface ActivityListResult {
  activities: ActivityResponse[];
  pagination: PaginationMeta;
}