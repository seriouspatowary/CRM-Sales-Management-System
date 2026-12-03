export enum PermissionName {
  USERS_CREATE = "users:create",
  USERS_READ = "users:read",
  USERS_UPDATE = "users:update",
  USERS_DELETE = "users:delete",

  ROLES_MANAGE = "roles:manage",

  LEADS_CREATE = "leads:create",
  LEADS_READ = "leads:read",
  LEADS_UPDATE = "leads:update",
  LEADS_DELETE = "leads:delete",
  LEADS_ASSIGN = "leads:assign",
  LEADS_CONVERT = "leads:convert",

  CUSTOMERS_CREATE = "customers:create",
  CUSTOMERS_READ = "customers:read",
  CUSTOMERS_UPDATE = "customers:update",
  CUSTOMERS_DELETE = "customers:delete",

  DEALS_CREATE = "deals:create",
  DEALS_READ = "deals:read",
  DEALS_UPDATE = "deals:update",
  DEALS_DELETE = "deals:delete",
  DEALS_CHANGE_STAGE = "deals:change_stage",
  DEALS_ASSIGN = "deals:assign",

  ACTIVITIES_CREATE = "activities:create",
  ACTIVITIES_READ = "activities:read",
  ACTIVITIES_UPDATE = "activities:update",
  ACTIVITIES_DELETE = "activities:delete",
  ACTIVITIES_COMPLETE = "activities:complete",

  TIMELINE_READ = "timeline:read",
  REPORTS_READ = "reports:read",

      // Lead access scope
    LEADS_SCOPE_ALL = "leads:scope:all",
    LEADS_SCOPE_TEAM = "leads:scope:team",
    LEADS_SCOPE_OWN = "leads:scope:own",

    // Customer access scope
    CUSTOMERS_SCOPE_ALL = "customers:scope:all",
    CUSTOMERS_SCOPE_TEAM = "customers:scope:team",
    CUSTOMERS_SCOPE_OWN = "customers:scope:own",

    // Deal access scope
    DEALS_SCOPE_ALL = "deals:scope:all",
    DEALS_SCOPE_TEAM = "deals:scope:team",
    DEALS_SCOPE_OWN = "deals:scope:own",

    // Activity access scope
    ACTIVITIES_SCOPE_ALL = "activities:scope:all",
    ACTIVITIES_SCOPE_TEAM = "activities:scope:team",
    ACTIVITIES_SCOPE_OWN = "activities:scope:own",

    // Report access scope
    REPORTS_SCOPE_ALL = "reports:scope:all",
    REPORTS_SCOPE_TEAM = "reports:scope:team",
}