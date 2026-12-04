import { Types } from "mongoose";

import { Lead } from "../models/lead.model.js";
import { Customer } from "../models/customer.model.js";
import { Deal } from "../models/deal.model.js";
import { Activity } from "../models/activity.model.js";

import { LeadStatus } from "../constants/lead.constants.js";

import {
  DealStage,
  CLOSED_DEAL_STAGES,
} from "../constants/deal.constants.js";

import { ActivityStatus } from "../constants/activity.constants.js";
import { ResourceType } from "../constants/resource.constants.js";

import { getResourceFilter } from "./resource-access.service.js";

import type { AuthUser } from "../types/auth.types.js";

import type {
  GetReportQuery,
} from "../validators/report.validator.js";

import type {
  DashboardResponse,
} from "../types/report.types.js";

import { User } from "../models/user.model.js";

import type {
  PipelineResponse,
  PipelineStageResponse,
  TeamPerformanceResult,
  TeamMemberPerformance,
} from "../types/report.types.js";

import type {
  GetTeamPerformanceQuery,
} from "../validators/report.validator.js";

const ZERO = Types.Decimal128.fromString("0");
const HUNDRED = Types.Decimal128.fromString("100");

function getDateFilter(
  query: GetReportQuery
): Record<string, unknown> {
  if (!query.fromDate && !query.toDate) {
    return {};
  }

  const createdAt: Record<string, Date> = {};

  if (query.fromDate) {
    createdAt.$gte = query.fromDate;
  }

  if (query.toDate) {
    const endDate = new Date(query.toDate);

    endDate.setUTCDate(endDate.getUTCDate() + 1);

    createdAt.$lt = endDate;
  }

  return { createdAt };
}

function calculateConversionRate(
  convertedLeads: number,
  totalLeads: number
): number {
  if (totalLeads === 0) {
    return 0;
  }

  return Number(
    ((convertedLeads / totalLeads) * 100).toFixed(2)
  );
}

async function getLeadStats(
  filter: Record<string, unknown>
) {
  const [result] = await Lead.aggregate<{
    totalLeads: number;
    newLeads: number;
    qualifiedLeads: number;
    convertedLeads: number;
  }>([
    {
      $match: filter,
    },
    {
      $group: {
        _id: null,

        totalLeads: {
          $sum: 1,
        },

        newLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", LeadStatus.NEW] },
              1,
              0,
            ],
          },
        },

        qualifiedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", LeadStatus.QUALIFIED] },
              1,
              0,
            ],
          },
        },

        convertedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", LeadStatus.CONVERTED] },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
      },
    },
  ]);

  return result ?? {
    totalLeads: 0,
    newLeads: 0,
    qualifiedLeads: 0,
    convertedLeads: 0,
  };
}

async function getDealStats(
  filter: Record<string, unknown>
) {
  const [result] = await Deal.aggregate<{
    totalDeals: number;
    openDeals: number;
    wonDeals: number;
    lostDeals: number;
    totalRevenue: string;
    expectedRevenue: string;
  }>([
    {
      $match: filter,
    },
    {
      $group: {
        _id: null,

        totalDeals: {
          $sum: 1,
        },

        openDeals: {
          $sum: {
            $cond: [
              {
                $in: ["$stage", CLOSED_DEAL_STAGES],
              },
              0,
              1,
            ],
          },
        },

        wonDeals: {
          $sum: {
            $cond: [
              { $eq: ["$stage", DealStage.WON] },
              1,
              0,
            ],
          },
        },

        lostDeals: {
          $sum: {
            $cond: [
              { $eq: ["$stage", DealStage.LOST] },
              1,
              0,
            ],
          },
        },

        totalRevenue: {
          $sum: {
            $cond: [
              { $eq: ["$stage", DealStage.WON] },
              "$value",
              ZERO,
            ],
          },
        },

        expectedRevenue: {
          $sum: {
            $cond: [
              {
                $in: ["$stage", CLOSED_DEAL_STAGES],
              },
              ZERO,
              {
                $divide: [
                  {
                    $multiply: [
                      "$value",
                      { $toDecimal: "$probability" },
                    ],
                  },
                  HUNDRED,
                ],
              },
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,

        totalDeals: 1,
        openDeals: 1,
        wonDeals: 1,
        lostDeals: 1,

        totalRevenue: {
          $toString: {
            $round: ["$totalRevenue", 2],
          },
        },

        expectedRevenue: {
          $toString: {
            $round: ["$expectedRevenue", 2],
          },
        },
      },
    },
  ]);

  return result ?? {
    totalDeals: 0,
    openDeals: 0,
    wonDeals: 0,
    lostDeals: 0,
    totalRevenue: "0",
    expectedRevenue: "0",
  };
}

async function getActivityStats(
  filter: Record<string, unknown>,
  now: Date
) {
  const [result] = await Activity.aggregate<{
    pendingActivities: number;
    overdueActivities: number;
  }>([
    {
      $match: {
        ...filter,
        status: ActivityStatus.PENDING,
      },
    },
    {
      $group: {
        _id: null,

        pendingActivities: {
          $sum: {
            $cond: [
              {
                $or: [
                  { $eq: ["$dueDate", null] },
                  { $gte: ["$dueDate", now] },
                ],
              },
              1,
              0,
            ],
          },
        },

        overdueActivities: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ["$dueDate", null] },
                  { $lt: ["$dueDate", now] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
      },
    },
  ]);

  return result ?? {
    pendingActivities: 0,
    overdueActivities: 0,
  };
}

export async function getDashboard(
  query: GetReportQuery,
  auth: AuthUser
): Promise<DashboardResponse> {
  const resourceFilter = await getResourceFilter(
    auth,
    ResourceType.REPORTS
  );

  const dateFilter = getDateFilter(query);

  const filter = {
    ...resourceFilter,
    ...dateFilter,
  };

  const now = new Date();

  const [
    leadStats,
    totalCustomers,
    dealStats,
    activityStats,
  ] = await Promise.all([
    getLeadStats(filter),

    Customer.countDocuments(filter),

    getDealStats(filter),

    getActivityStats(filter, now),
  ]);

  const conversionRate = calculateConversionRate(
    leadStats.convertedLeads,
    leadStats.totalLeads
  );

  return {
    ...leadStats,

    totalCustomers,

    ...dealStats,

    conversionRate,

    ...activityStats,
  };
}

export async function getPipeline(
  query: GetReportQuery,
  auth: AuthUser
): Promise<PipelineResponse> {
  const resourceFilter = await getResourceFilter(
    auth,
    ResourceType.REPORTS
  );

  const filter = {
    ...resourceFilter,
    ...getDateFilter(query),
  };

  const [result] = await Deal.aggregate<{
    stages: PipelineStageResponse[];
    totals: {
      totalDeals: number;
      totalValue: string;
    }[];
  }>([
    {
      $match: filter,
    },
    {
      $facet: {
        stages: [
          {
            $group: {
              _id: "$stage",

              count: {
                $sum: 1,
              },

              totalValue: {
                $sum: "$value",
              },

              expectedRevenue: {
                $sum: {
                  $cond: [
                    {
                      $in: ["$stage", CLOSED_DEAL_STAGES],
                    },
                    ZERO,
                    {
                      $divide: [
                        {
                          $multiply: [
                            "$value",
                            { $toDecimal: "$probability" },
                          ],
                        },
                        HUNDRED,
                      ],
                    },
                  ],
                },
              },
            },
          },
          {
            $project: {
              _id: 0,
              stage: "$_id",
              count: 1,

              totalValue: {
                $toString: {
                  $round: ["$totalValue", 2],
                },
              },

              expectedRevenue: {
                $toString: {
                  $round: ["$expectedRevenue", 2],
                },
              },
            },
          },
        ],

        totals: [
          {
            $group: {
              _id: null,

              totalDeals: {
                $sum: 1,
              },

              totalValue: {
                $sum: "$value",
              },
            },
          },
          {
            $project: {
              _id: 0,
              totalDeals: 1,

              totalValue: {
                $toString: {
                  $round: ["$totalValue", 2],
                },
              },
            },
          },
        ],
      },
    },
  ]);

  const stageMap = new Map(
    (result?.stages ?? []).map(stage => [
      stage.stage,
      stage,
    ])
  );

  const stages = Object.values(DealStage).map(stage => {
    return stageMap.get(stage) ?? {
      stage,
      count: 0,
      totalValue: "0",
      expectedRevenue: "0",
    };
  });

  return {
    stages,

    totalDeals: result?.totals[0]?.totalDeals ?? 0,

    totalValue: result?.totals[0]?.totalValue ?? "0",
  };
}

function countWhen(condition: Record<string, unknown>) {
  return {
    $sum: {
      $cond: [condition, 1, 0],
    },
  };
}

function moneyToString(field: string) {
  return {
    $toString: {
      $round: [field, 2],
    },
  };
}

export async function getTeamPerformance(
  query: GetTeamPerformanceQuery,
  auth: AuthUser
): Promise<TeamPerformanceResult> {
  const resourceFilter = await getResourceFilter(
    auth,
    ResourceType.REPORTS
  );

  const userFilter: Record<string, unknown> = {
    isActive: true,
  };

  if (resourceFilter.assignedTo) {
    userFilter._id = resourceFilter.assignedTo;
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    User.find(userFilter)
      .select("_id name email")
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),

    User.countDocuments(userFilter),
  ]);

  const pagination = {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.ceil(total / query.limit),
  };

  if (users.length === 0) {
    return {
      members: [],
      pagination,
    };
  }

  const userIds = users.map(user => user._id);

  const filter = {
    assignedTo: {
      $in: userIds,
    },
    ...getDateFilter(query),
  };

  const now = new Date();

  const [
    leadStats,
    customerStats,
    dealStats,
    activityStats,
  ] = await Promise.all([
    Lead.aggregate([
      {
        $match: filter,
      },
      {
        $group: {
          _id: "$assignedTo",

          totalLeads: {
            $sum: 1,
          },

          qualifiedLeads: countWhen({
            $eq: ["$status", LeadStatus.QUALIFIED],
          }),

          convertedLeads: countWhen({
            $eq: ["$status", LeadStatus.CONVERTED],
          }),
        },
      },
    ]),

    Customer.aggregate([
      {
        $match: filter,
      },
      {
        $group: {
          _id: "$assignedTo",

          totalCustomers: {
            $sum: 1,
          },
        },
      },
    ]),

    Deal.aggregate([
      {
        $match: filter,
      },
      {
        $group: {
          _id: "$assignedTo",

          totalDeals: {
            $sum: 1,
          },

          openDeals: {
            $sum: {
              $cond: [
                {
                  $in: ["$stage", CLOSED_DEAL_STAGES],
                },
                0,
                1,
              ],
            },
          },

          wonDeals: countWhen({
            $eq: ["$stage", DealStage.WON],
          }),

          lostDeals: countWhen({
            $eq: ["$stage", DealStage.LOST],
          }),

          totalRevenue: {
            $sum: {
              $cond: [
                {
                  $eq: ["$stage", DealStage.WON],
                },
                "$value",
                ZERO,
              ],
            },
          },

          expectedRevenue: {
            $sum: {
              $cond: [
                {
                  $in: ["$stage", CLOSED_DEAL_STAGES],
                },
                ZERO,
                {
                  $divide: [
                    {
                      $multiply: [
                        "$value",
                        { $toDecimal: "$probability" },
                      ],
                    },
                    HUNDRED,
                  ],
                },
              ],
            },
          },
        },
      },
      {
        $project: {
          totalDeals: 1,
          openDeals: 1,
          wonDeals: 1,
          lostDeals: 1,

          totalRevenue: moneyToString("$totalRevenue"),

          expectedRevenue: moneyToString("$expectedRevenue"),
        },
      },
    ]),

    Activity.aggregate([
      {
        $match: {
          ...filter,
          status: ActivityStatus.PENDING,
        },
      },
      {
        $group: {
          _id: "$assignedTo",

          pendingActivities: countWhen({
            $or: [
              { $eq: ["$dueDate", null] },
              { $gte: ["$dueDate", now] },
            ],
          }),

          overdueActivities: countWhen({
            $and: [
              { $ne: ["$dueDate", null] },
              { $lt: ["$dueDate", now] },
            ],
          }),
        },
      },
    ]),
  ]);

  const leadMap = new Map(
    leadStats.map(item => [
      item._id.toString(),
      item,
    ])
  );

  const customerMap = new Map(
    customerStats.map(item => [
      item._id.toString(),
      item,
    ])
  );

  const dealMap = new Map(
    dealStats.map(item => [
      item._id.toString(),
      item,
    ])
  );

  const activityMap = new Map(
    activityStats.map(item => [
      item._id.toString(),
      item,
    ])
  );

  const members: TeamMemberPerformance[] = users.map(user => {
    const userId = user._id.toString();

    const leads = leadMap.get(userId);
    const customers = customerMap.get(userId);
    const deals = dealMap.get(userId);
    const activities = activityMap.get(userId);

    const totalLeads = leads?.totalLeads ?? 0;
    const convertedLeads = leads?.convertedLeads ?? 0;

    return {
      userId,
      name: user.name,
      email: user.email,

      totalLeads,

      qualifiedLeads: leads?.qualifiedLeads ?? 0,

      convertedLeads,

      totalCustomers: customers?.totalCustomers ?? 0,

      totalDeals: deals?.totalDeals ?? 0,

      openDeals: deals?.openDeals ?? 0,

      wonDeals: deals?.wonDeals ?? 0,

      lostDeals: deals?.lostDeals ?? 0,

      totalRevenue: deals?.totalRevenue ?? "0",

      expectedRevenue: deals?.expectedRevenue ?? "0",

      conversionRate: calculateConversionRate(
        convertedLeads,
        totalLeads
      ),

      pendingActivities: activities?.pendingActivities ?? 0,

      overdueActivities: activities?.overdueActivities ?? 0,
    };
  });

  return {
    members,
    pagination,
  };
}