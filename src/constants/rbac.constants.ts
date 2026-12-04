import { RoleName } from "./role.constants.js";
import { PermissionName } from "./permission.constants.js";

export const DEFAULT_ROLES = [
  {
    name: RoleName.ADMIN,
    description: "Complete CRM administration",
  },
  {
    name: RoleName.SALES_MANAGER,
    description: "Manage sales team and performance",
  },
  {
    name: RoleName.SALES_EXECUTIVE,
    description: "Manage assigned sales resources",
  },
];

export const ROLE_PERMISSIONS: Record<
  RoleName,
  PermissionName[]
> = {
   [RoleName.ADMIN]: Object.values(PermissionName),

   [RoleName.SALES_MANAGER]: [
    PermissionName.LEADS_READ,
    PermissionName.LEADS_ASSIGN,

    PermissionName.CUSTOMERS_READ,
    PermissionName.CUSTOMERS_CREATE,
    PermissionName.CUSTOMERS_UPDATE,

    PermissionName.DEALS_CREATE,
    PermissionName.DEALS_READ,
    PermissionName.DEALS_UPDATE,
    PermissionName.DEALS_CHANGE_STAGE,
    PermissionName.DEALS_ASSIGN,

    PermissionName.ACTIVITIES_READ,

    PermissionName.TIMELINE_READ,
    PermissionName.REPORTS_READ,

    PermissionName.LEADS_SCOPE_TEAM,
    PermissionName.CUSTOMERS_SCOPE_TEAM,
    PermissionName.DEALS_SCOPE_TEAM,
    PermissionName.ACTIVITIES_SCOPE_TEAM,
    PermissionName.REPORTS_SCOPE_TEAM,
    ],

   [RoleName.SALES_EXECUTIVE]: [
    PermissionName.LEADS_CREATE,
    PermissionName.LEADS_READ,
    PermissionName.LEADS_UPDATE,
    PermissionName.LEADS_CONVERT,

    PermissionName.CUSTOMERS_CREATE,
    PermissionName.CUSTOMERS_READ,
    PermissionName.CUSTOMERS_UPDATE,

    PermissionName.DEALS_CREATE,
    PermissionName.DEALS_READ,
    PermissionName.DEALS_UPDATE,
    PermissionName.DEALS_CHANGE_STAGE,

    PermissionName.ACTIVITIES_CREATE,
    PermissionName.ACTIVITIES_READ,
    PermissionName.ACTIVITIES_UPDATE,
    PermissionName.ACTIVITIES_COMPLETE,

    PermissionName.TIMELINE_READ,
    PermissionName.LEADS_SCOPE_OWN,
    PermissionName.CUSTOMERS_SCOPE_OWN,
    PermissionName.DEALS_SCOPE_OWN,
    PermissionName.ACTIVITIES_SCOPE_OWN,
  ],
};