# CRM Sales Management System - MongoDB Database Design

## 1. Database Overview

The CRM Sales Management System uses MongoDB as its primary database and Mongoose for schema definition, validation, relationship management and database operations.

The database is designed to support:

- Secure authentication and session management.
- Database-backed Role-Based Access Control (RBAC).
- User reporting hierarchy.
- Resource-level authorization.
- Lead and customer management.
- Deal and sales pipeline management.
- Activity and follow-up management.
- Timeline and audit history.
- Sales reporting and analytics.

MongoDB references are used to maintain relationships between independently managed entities.

MongoDB Atlas or a MongoDB replica set supporting multi-document transactions is required.

---

## 2. Database Collections

The application consists of 11 collections.

| Collection | Purpose |
|---|---|
| users | User accounts and reporting hierarchy |
| roles | Role definitions |
| permissions | Permission definitions |
| user_roles | User-role mappings |
| role_permissions | Role-permission mappings |
| refresh_tokens | Authentication and session management |
| leads | Lead management |
| customers | Customer management |
| deals | Sales opportunities and pipeline management |
| activities | Sales activities and follow-ups |
| timeline_logs | CRM event history |

All collections use MongoDB ObjectId as the primary identifier.

---

## 3. Collection Schemas

### 3.1 Users Collection

Collection name: `users`

Stores user information, authentication credentials, account status and reporting relationships.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | User's full name |
| email | String | Unique email address |
| phone | String | Contact number |
| password | String | bcrypt password hash |
| managerId | ObjectId / null | Reference to reporting manager |
| isActive | Boolean | Account status |
| createdAt | Date | Account creation timestamp |
| updatedAt | Date | Last modification timestamp |

Design decisions:

- Email addresses are unique.
- Passwords are hashed using bcrypt.
- Passwords are excluded from default database queries.
- The managerId field references another document in the users collection.
- The reporting hierarchy is maintained independently of role definitions.
- The default account status is active.
- Nested reporting relationships are resolved using MongoDB `$graphLookup`.

---

### 3.2 Roles Collection

Collection name: `roles`

Stores role definitions independently of user accounts.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | Unique role name |
| description | String | Role description |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last modification timestamp |

Default roles:

- ADMIN
- SALES_MANAGER
- SALES_EXECUTIVE

Design decisions:

- Roles are maintained in a separate collection.
- Role names are unique.
- Additional roles can be introduced without changing the user schema.
- Roles are initialized through database seeding.

---

### 3.3 Permissions Collection

Collection name: `permissions`

Stores individual application permissions.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | Unique permission identifier |
| description | String | Permission description |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last modification timestamp |

Example permissions:

```text
users:create
users:read
users:update
users:delete

leads:create
leads:read
leads:update
leads:delete
leads:assign
leads:convert

customers:create
customers:read
customers:update
customers:delete

deals:create
deals:read
deals:update

activities:create
activities:read
activities:update
activities:delete
activities:complete

timeline:read
reports:read
```

Resource-level permission examples:

```text
leads:scope:all
leads:scope:team
leads:scope:own

customers:scope:all
customers:scope:team
customers:scope:own

deals:scope:all
deals:scope:team
deals:scope:own

activities:scope:all
activities:scope:team
activities:scope:own

reports:scope:all
reports:scope:team
```

Design decisions:

- Permissions are stored independently of roles.
- Permission names are unique.
- Operation permissions and resource access permissions are maintained separately.
- Authorization is based on assigned permissions rather than exclusively on hardcoded role names.

---

### 3.4 User Roles Collection

Collection name: `user_roles`

Maintains the many-to-many relationship between users and roles.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| userId | ObjectId | Reference to users |
| roleId | ObjectId | Reference to roles |
| createdAt | Date | Mapping creation timestamp |

Design decisions:

- A user can be associated with multiple roles.
- A role can be assigned to multiple users.
- A compound unique index prevents duplicate user-role mappings.
- Role assignments are maintained independently of user information.

---

### 3.5 Role Permissions Collection

Collection name: `role_permissions`

Maintains the many-to-many relationship between roles and permissions.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| roleId | ObjectId | Reference to roles |
| permissionId | ObjectId | Reference to permissions |
| createdAt | Date | Mapping creation timestamp |

Design decisions:

- A role can contain multiple permissions.
- A permission can be assigned to multiple roles.
- A compound unique index prevents duplicate role-permission mappings.
- Permissions can be managed independently of user records.

The application resolves user roles and permissions using MongoDB aggregation pipelines.

---

### 3.6 Refresh Tokens Collection

Collection name: `refresh_tokens`

Stores refresh token information and authentication session history.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| userId | ObjectId | Reference to users |
| tokenHash | String | SHA-256 hash of refresh token |
| familyId | String | Token family identifier |
| expiresAt | Date | Session expiration timestamp |
| usedAt | Date / null | Token consumption timestamp |
| revokedAt | Date / null | Token revocation timestamp |
| createdAt | Date | Token creation timestamp |

Design decisions:

- Raw refresh tokens are never stored in the database.
- Refresh tokens are stored as SHA-256 hashes.
- Each refresh token belongs to a token family.
- Token rotation is performed after successful refresh requests.
- Previously consumed tokens are retained until expiration to support reuse detection.
- Compromised token families can be revoked.
- Logout revokes the associated token family.
- A TTL index automatically removes expired refresh token records.
- Authentication independently validates expiration without relying on TTL cleanup timing.
- Session management does not require a separate Redis dependency.

---

### 3.7 Leads Collection

Collection name: `leads`

Stores potential customer information and lead qualification details.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | Lead name |
| email | String | Contact email |
| phone | String | Contact number |
| company | String | Company name |
| source | String | Lead generation source |
| status | String | Current lead status |
| priority | String | Lead priority |
| assignedTo | ObjectId / null | Reference to assigned user |
| createdBy | ObjectId | Reference to creator |
| description | String | Additional information |
| convertedAt | Date / null | Lead conversion timestamp |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last modification timestamp |

Supported lead sources:

- WEBSITE
- REFERRAL
- SOCIAL_MEDIA
- EMAIL
- PHONE
- OTHER

Supported lead statuses:

- NEW
- CONTACTED
- QUALIFIED
- UNQUALIFIED
- CONVERTED
- LOST

Supported priorities:

- LOW
- MEDIUM
- HIGH

Design decisions:

- Newly created leads have NEW status.
- The default priority is MEDIUM.
- Lead assignment is maintained through the assignedTo field.
- Administrators can create unassigned leads.
- Sales Executives creating leads are automatically assigned ownership.
- Only qualified leads can be converted.
- Converted leads retain their original records.
- Converted leads cannot be converted again.
- Lead deletion is restricted to Admin users.
- Leads associated with dependent CRM records cannot be deleted.

---

### 3.8 Customers Collection

Collection name: `customers`

Stores customer information and original lead relationships.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | Customer name |
| email | String | Contact email |
| phone | String | Contact number |
| company | String | Company name |
| address | String | Customer address |
| leadId | ObjectId / null | Reference to original lead |
| assignedTo | ObjectId | Reference to assigned user |
| createdBy | ObjectId | Reference to creator |
| status | String | Customer status |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last modification timestamp |

Supported statuses:

- ACTIVE
- INACTIVE

Design decisions:

- Customers can be created directly or through lead conversion.
- Directly created customers have a null leadId.
- Converted customers retain their original lead reference.
- A partial unique index on leadId prevents duplicate lead conversion.
- Multiple directly created customers can have null lead references.
- Customer email addresses are not treated as unique identifiers.
- Sales Managers can create, view and update customers within their reporting hierarchy.
- Customer deletion is restricted to Admin users.
- Customers associated with original leads, deals or activities cannot be deleted.
- Such customers can instead be marked as inactive.

---

### 3.9 Deals Collection

Collection name: `deals`

Stores sales opportunities, monetary values, probabilities and pipeline stages.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| name | String | Deal name |
| customerId | ObjectId | Reference to associated customer |
| leadId | ObjectId / null | Reference to original lead |
| assignedTo | ObjectId | Reference to assigned user |
| createdBy | ObjectId | Reference to creator |
| value | Decimal128 | Deal monetary value |
| probability | Number | Probability of successful closure |
| expectedClosingDate | Date | Expected closing date |
| stage | String | Current pipeline stage |
| description | String | Deal description |
| lostReason | String / null | Reason for losing the deal |
| closedAt | Date / null | Deal closure timestamp |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last modification timestamp |

Supported pipeline stages:

- QUALIFICATION
- DISCOVERY
- PROPOSAL
- NEGOTIATION
- WON
- LOST

Design decisions:

- Every deal must reference an existing customer.
- The original lead reference is derived from the associated customer.
- New deals start in the QUALIFICATION stage.
- Deal value must be greater than zero.
- Probability must remain between 0 and 100.
- The default probability is 10.
- Decimal128 is used for monetary values to avoid binary floating-point precision issues.
- Monetary values are serialized as decimal strings in API responses.
- Deal status is derived from the current pipeline stage.
- Expected revenue is calculated dynamically.
- WON deals have a probability of 100.
- LOST deals have a probability of 0.
- A reason is mandatory when marking a deal as LOST.
- Closed deals cannot be reopened through standard deal operations.
- No deal deletion API is exposed, including for Admin users.

Expected revenue calculation:

```text
Expected Revenue = Deal Value × Probability / 100
```

Expected revenue is not stored as a separate database field to avoid redundant and inconsistent values.

---

### 3.10 Activities Collection

Collection name: `activities`

Stores sales activities, notes, reminders and follow-ups.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| type | String | Activity type |
| title | String | Activity title |
| description | String | Activity description |
| assignedTo | ObjectId | Reference to assigned user |
| relatedEntityType | String | Type of associated CRM entity |
| relatedEntityId | ObjectId | Identifier of associated entity |
| dueDate | Date / null | Activity due date |
| status | String | Stored activity status |
| createdBy | ObjectId | Reference to creator |
| completedAt | Date / null | Activity completion timestamp |
| createdAt | Date | Creation timestamp |
| updatedAt | Date | Last modification timestamp |

Supported activity types:

- CALL
- EMAIL
- MEETING
- DEMO
- FOLLOW_UP
- REMINDER
- NOTE

Supported related entities:

- LEAD
- CUSTOMER
- DEAL
- USER

Stored activity statuses:

- PENDING
- COMPLETED

Derived activity status:

- OVERDUE

Design decisions:

- Activities use polymorphic references through relatedEntityType and relatedEntityId.
- This allows a single collection to support activities associated with different CRM entities.
- OVERDUE status is calculated dynamically when a pending activity has passed its due date.
- No scheduled background job is required to update overdue statuses.
- Notes are considered completed when created.
- Notes do not require a due date.
- Other activity types require a valid future due date during creation.
- Completed activities cannot be modified through standard update operations.
- Sales Managers can monitor team activities.
- Sales Executives can manage their assigned activities.
- Activity deletion is restricted to Admin users.

---

### 3.11 Timeline Logs Collection

Collection name: `timeline_logs`

Stores important CRM events and operational audit history.

| Field | Data Type | Description |
|---|---|---|
| _id | ObjectId | Primary identifier |
| action | String | Type of CRM event |
| entityType | String | Type of associated entity |
| entityId | ObjectId | Identifier of associated entity |
| performedBy | ObjectId | Reference to responsible user |
| previousValue | Mixed / null | Previous field values |
| newValue | Mixed / null | Updated field values |
| createdAt | Date | Event timestamp |

Supported entity types:

- LEAD
- CUSTOMER
- DEAL
- ACTIVITY
- USER

Examples of timeline actions:

- LEAD_CREATED
- LEAD_UPDATED
- LEAD_ASSIGNED
- LEAD_REASSIGNED
- LEAD_STATUS_CHANGED
- LEAD_PRIORITY_CHANGED
- LEAD_CONVERTED
- CUSTOMER_CREATED
- CUSTOMER_UPDATED
- DEAL_CREATED
- DEAL_UPDATED
- DEAL_ASSIGNED
- DEAL_REASSIGNED
- DEAL_STAGE_CHANGED
- DEAL_WON
- DEAL_LOST
- ACTIVITY_CREATED
- ACTIVITY_UPDATED
- ACTIVITY_COMPLETED
- ACTIVITY_DELETED
- NOTE_ADDED
- FOLLOW_UP_CREATED
- FOLLOW_UP_COMPLETED

Design decisions:

- Timeline records store relevant previous and updated values.
- Embedded snapshots preserve information about individual events.
- Timeline records use polymorphic entity references.
- Timeline access is restricted by resource-level authorization.
- No independent timeline update or deletion API is exposed.
- Activity deletion events are retained against the associated entity.
- When an eligible lead or customer is permanently deleted, its associated timeline records are also removed.
- The timeline is intended for operational CRM history rather than an immutable compliance audit log.

---

## 4. Database Relationships

| Source Collection | Target Collection | Relationship | Reference Field |
|---|---|---|---|
| users | users | Self-reference | managerId |
| user_roles | users | Many-to-one | userId |
| user_roles | roles | Many-to-one | roleId |
| role_permissions | roles | Many-to-one | roleId |
| role_permissions | permissions | Many-to-one | permissionId |
| refresh_tokens | users | Many-to-one | userId |
| leads | users | Many-to-one | assignedTo |
| leads | users | Many-to-one | createdBy |
| customers | leads | Optional one-to-one | leadId |
| customers | users | Many-to-one | assignedTo |
| customers | users | Many-to-one | createdBy |
| deals | customers | Many-to-one | customerId |
| deals | leads | Optional many-to-one | leadId |
| deals | users | Many-to-one | assignedTo |
| deals | users | Many-to-one | createdBy |
| activities | users | Many-to-one | assignedTo |
| activities | users | Many-to-one | createdBy |
| activities | CRM entities | Polymorphic reference | relatedEntityId |
| timeline_logs | users | Many-to-one | performedBy |
| timeline_logs | CRM entities | Polymorphic reference | entityId |

MongoDB does not enforce relational foreign-key constraints.

The service layer validates entity existence, ownership, assignment eligibility and business relationships before performing database operations.

---

## 5. Indexing Strategy

Indexes are defined based on frequently accessed fields, authentication queries, relationship lookups, resource-level authorization, filtering and sorting requirements.

MongoDB automatically creates a unique index on the `_id` field of each collection.

The following indexes are defined in addition to the default primary indexes.

### 5.1 Users Indexes

| Index | Type | Purpose |
|---|---|---|
| email | Unique | Authentication and duplicate prevention |
| managerId, isActive | Compound | Reporting hierarchy lookup |
| createdAt | Single field | Date sorting |
| isActive, createdAt | Compound | Account status filtering |

```typescript
userSchema.index({ managerId: 1, isActive: 1 });

userSchema.index({ createdAt: -1 });

userSchema.index({ isActive: 1, createdAt: -1 });
```

The unique email index supports login queries and prevents duplicate user accounts.

---

### 5.2 Roles Indexes

| Index | Type | Purpose |
|---|---|---|
| name | Unique | Prevent duplicate role names |

---

### 5.3 Permissions Indexes

| Index | Type | Purpose |
|---|---|---|
| name | Unique | Prevent duplicate permission names |

---

### 5.4 User Roles Indexes

| Index | Type | Purpose |
|---|---|---|
| userId, roleId | Compound unique | Prevent duplicate role assignments |
| roleId | Single field | Reverse role lookup |

```typescript
userRoleSchema.index(
  { userId: 1, roleId: 1 },
  { unique: true }
);

userRoleSchema.index({ roleId: 1 });
```

---

### 5.5 Role Permissions Indexes

| Index | Type | Purpose |
|---|---|---|
| roleId, permissionId | Compound unique | Prevent duplicate permission mappings |
| permissionId | Single field | Reverse permission lookup |

```typescript
rolePermissionSchema.index(
  { roleId: 1, permissionId: 1 },
  { unique: true }
);

rolePermissionSchema.index({ permissionId: 1 });
```

---

### 5.6 Refresh Tokens Indexes

| Index | Type | Purpose |
|---|---|---|
| tokenHash | Unique | Refresh token lookup |
| userId | Single field | User session lookup |
| familyId | Single field | Token family lookup and revocation |
| expiresAt | TTL | Automatic expired token cleanup |
| familyId, userId, revokedAt, usedAt, expiresAt | Compound | Active session validation |

```typescript
refreshTokenSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

refreshTokenSchema.index({ userId: 1 });

refreshTokenSchema.index({ familyId: 1 });

refreshTokenSchema.index({
  familyId: 1,
  userId: 1,
  revokedAt: 1,
  usedAt: 1,
  expiresAt: 1
});
```

---

### 5.7 Leads Indexes

| Index | Type | Purpose |
|---|---|---|
| assignedTo, status, createdAt | Compound | Scoped lead status filtering |
| assignedTo, createdAt | Compound | Assigned lead listing |
| status, createdAt | Compound | Lead status filtering |
| source, createdAt | Compound | Lead source filtering |
| createdAt | Single field | Date filtering and sorting |

```typescript
leadSchema.index({
  assignedTo: 1,
  status: 1,
  createdAt: -1
});

leadSchema.index({
  assignedTo: 1,
  createdAt: -1
});

leadSchema.index({
  status: 1,
  createdAt: -1
});

leadSchema.index({
  source: 1,
  createdAt: -1
});

leadSchema.index({ createdAt: -1 });
```

---

### 5.8 Customers Indexes

| Index | Type | Purpose |
|---|---|---|
| leadId | Partial unique | Prevent duplicate lead conversion |
| email | Single field | Customer email lookup |
| assignedTo, createdAt | Compound | Scoped customer listing |
| status, createdAt | Compound | Customer status filtering |
| createdAt | Single field | Date sorting |

```typescript
customerSchema.index(
  { leadId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      leadId: { $type: "objectId" }
    }
  }
);

customerSchema.index({ email: 1 });

customerSchema.index({
  assignedTo: 1,
  createdAt: -1
});

customerSchema.index({
  status: 1,
  createdAt: -1
});

customerSchema.index({ createdAt: -1 });
```

The partial unique index applies only when leadId contains an ObjectId.

This prevents duplicate conversion of the same lead while allowing multiple directly created customers with null lead references.

---

### 5.9 Deals Indexes

| Index | Type | Purpose |
|---|---|---|
| customerId | Single field | Customer deal lookup |
| leadId | Single field | Original lead lookup |
| assignedTo, stage | Compound | Scoped pipeline queries |
| assignedTo, createdAt | Compound | Assigned deal listing |
| stage, expectedClosingDate | Compound | Pipeline and closing date filtering |
| stage, closedAt | Compound | Closed deal lookup |
| createdAt | Single field | Date sorting |

```typescript
dealSchema.index({ customerId: 1 });

dealSchema.index({ leadId: 1 });

dealSchema.index({
  assignedTo: 1,
  stage: 1
});

dealSchema.index({
  assignedTo: 1,
  createdAt: -1
});

dealSchema.index({
  stage: 1,
  expectedClosingDate: 1
});

dealSchema.index({
  stage: 1,
  closedAt: -1
});

dealSchema.index({ createdAt: -1 });
```

---

### 5.10 Activities Indexes

| Index | Type | Purpose |
|---|---|---|
| assignedTo, status, dueDate | Compound | Scoped pending and overdue activities |
| relatedEntityType, relatedEntityId, createdAt | Compound | Related entity activity history |
| status, dueDate | Compound | Pending and overdue filtering |
| assignedTo, createdAt | Compound | Assigned activity listing |
| createdAt | Single field | Date sorting |

```typescript
activitySchema.index({
  assignedTo: 1,
  status: 1,
  dueDate: 1
});

activitySchema.index({
  relatedEntityType: 1,
  relatedEntityId: 1,
  createdAt: -1
});

activitySchema.index({
  status: 1,
  dueDate: 1
});

activitySchema.index({
  assignedTo: 1,
  createdAt: -1
});

activitySchema.index({ createdAt: -1 });
```

---

### 5.11 Timeline Logs Indexes

| Index | Type | Purpose |
|---|---|---|
| entityType, entityId, createdAt | Compound | Entity timeline retrieval |
| performedBy, createdAt | Compound | User activity history |
| action, createdAt | Compound | Event action filtering |
| createdAt | Single field | Date sorting |

```typescript
timelineSchema.index({
  entityType: 1,
  entityId: 1,
  createdAt: -1
});

timelineSchema.index({
  performedBy: 1,
  createdAt: -1
});

timelineSchema.index({
  action: 1,
  createdAt: -1
});

timelineSchema.index({ createdAt: -1 });
```

---

## 6. Database-Backed RBAC Design

The application implements Role-Based Access Control using separate collections for users, roles, permissions and their mappings.

The permission resolution flow is:

```text
users
  -> user_roles
  -> roles
  -> role_permissions
  -> permissions
```

MongoDB aggregation pipelines are used to resolve assigned roles and permissions.

This design supports:

- Multiple roles per user.
- Multiple permissions per role.
- Reusable permissions across roles.
- Extensible authorization rules.
- Separation of authentication and authorization.
- Independent reporting hierarchy.

Default roles and permission mappings are initialized through database seeding.

---

## 7. Resource-Level Authorization

Operation-level permissions determine which actions a user can perform.

Resource-level permissions determine which records a user can access.

The application implements three access scopes.

| Scope | Description |
|---|---|
| ALL | Access records across the organization |
| TEAM | Access records assigned to the user and nested subordinates |
| OWN | Access records assigned to the authenticated user |

Example of own-level resource filtering:

```typescript
{
  assignedTo: userId
}
```

Example of team-level resource filtering:

```typescript
{
  assignedTo: {
    $in: [userId, ...subordinateIds]
  }
}
```

MongoDB `$graphLookup` is used to resolve nested reporting relationships through the managerId field.

Authorization filters are combined with client-provided filters before executing database queries.

This prevents users from accessing unauthorized records by modifying request parameters or supplying another user's identifier.

---

## 8. Database Transactions

MongoDB multi-document transactions are used where multiple related database operations must remain consistent.

### Lead Conversion

The lead conversion process performs the following operations within a transaction:

1. Validate the lead and its qualification status.
2. Validate the assigned sales executive.
3. Create a customer.
4. Create the initial deal.
5. Update the lead status to CONVERTED.
6. Record the associated timeline events.

If any transactional operation fails, the related writes are rolled back.

The partial unique customer lead index provides additional protection against duplicate conversion.

### Other Transactional Operations

Transactions are also used for operations such as:

- Refresh token rotation.
- Customer creation with timeline records.
- Deal creation with timeline records.
- Lead assignment changes.
- Deal stage transitions.
- Activity creation.
- Activity completion.
- Eligible record deletion.

Transactions improve consistency between CRM records and their associated timeline events.

MongoDB references are not database-enforced foreign keys. Application-level relationship checks and transactions reduce inconsistency but do not eliminate every possible concurrent relationship creation or deletion conflict.

---

## 9. Database Connection Pooling

The application uses Mongoose connection pooling to manage database connections efficiently.

Default connection pool configuration:

| Configuration | Default Value |
|---|---|
| Minimum pool size | 2 |
| Maximum pool size | 20 |
| Server selection timeout | 5000 ms |
| Wait queue timeout | 5000 ms |
| Maximum idle time | 60000 ms |

The minimum and maximum pool sizes are configurable through environment variables.

```env
DB_MIN_POOL_SIZE=2
DB_MAX_POOL_SIZE=20
```

Connection pooling provides the following benefits:

- Reuses existing database connections.
- Reduces connection establishment overhead.
- Supports concurrent database operations.
- Limits unnecessary database connections.
- Improves database resource utilization.

The application establishes its database connection before accepting HTTP requests.

---

## 10. Aggregation and Query Optimization

MongoDB aggregation pipelines are used for complex queries and sales reporting.

### $match

Used for filtering records based on authorization scope, status, date ranges and other request parameters.

### $lookup

Used for retrieving related documents from other collections.

Examples include:

- Assigned user information.
- User roles and permissions.
- Customer relationships.
- Deal relationships.
- Timeline actor information.

This reduces the need for individual application-level database queries for each returned record.

### $graphLookup

Used to resolve nested user reporting relationships.

This supports team-level authorization without maintaining a separate hierarchy collection.

### $project

Used to return only required fields and construct API response objects.

Sensitive fields such as password hashes are excluded from user-facing responses.

### $group

Used to calculate aggregated sales statistics.

Examples include:

- Total leads.
- Converted leads.
- Total deals.
- Won deals.
- Lost deals.
- Total revenue.
- Expected revenue.
- Team performance.

### $facet

Used where appropriate to retrieve paginated records and total matching record counts within a single aggregation pipeline.

Independent reporting queries are executed concurrently where appropriate.

---

## 11. Search, Filtering and Pagination

List endpoints support server-side search, filtering, sorting and pagination.

The default page size is 10, and the maximum page size is 100.

Example lead query:

```http
GET /api/leads?status=QUALIFIED&priority=HIGH&page=1&limit=10
```

Example deal query:

```http
GET /api/deals?status=OPEN&minValue=100000&maxValue=200000&page=1&limit=10
```

Pagination metadata:

```json
{
  "page": 1,
  "limit": 10,
  "total": 45,
  "totalPages": 5
}
```

Indexes support frequently used filtering and sorting operations.

Not every possible combination of filters and sorting fields is covered by an index.

Case-insensitive substring searches using regular expressions may require scanning multiple documents.

Query execution plans can be evaluated using:

```javascript
db.leads.find({
  status: "QUALIFIED"
}).explain("executionStats")
```

Additional indexes should be introduced based on actual query patterns and performance measurements.

Unnecessary indexes are avoided because indexes consume storage and increase write overhead.

---

## 12. Data Integrity and Deletion Policies

Deletion operations are restricted according to the principle of least privilege.

| Collection | Deletion Policy |
|---|---|
| users | Admin only, subject to business validations |
| leads | Admin only, subject to relationship validations |
| customers | Admin only, subject to relationship validations |
| deals | No deletion endpoint exposed |
| activities | Admin only |
| timeline_logs | No independent deletion endpoint exposed |
| refresh_tokens | Automatic expiration cleanup through TTL |

Additional business rules:

- Converted leads cannot be deleted.
- Leads associated with customers, deals or activities cannot be deleted.
- Customers associated with original leads, deals or activities cannot be deleted.
- Customers can be marked as inactive instead of being deleted.
- Closed deals remain in the database to preserve sales history.
- Activity deletion events are recorded in the timeline of the associated entity.
- Eligible lead and customer deletion also removes their associated timeline records.
- Duplicate lead conversion is prevented through business validation and a partial unique index.

---

## 13. Database Security

The database design incorporates the following security practices:

- bcrypt password hashing.
- SHA-256 refresh token hashing.
- Unique user email constraints.
- Refresh token family tracking.
- Refresh token expiration and revocation.
- Database-backed RBAC.
- Resource-level authorization.
- Server-side input validation.
- Database query-level access restrictions.
- Sensitive field exclusion.
- Environment-based database credentials.
- Centralized database error handling.

Database credentials, JWT secrets and administrator passwords are maintained through environment variables and are not committed to source control.

---

## 14. Database Design Decisions and Assumptions

### Reference-Based Modelling

MongoDB references are used instead of embedding complete user, customer, lead and deal documents.

These entities are independently managed and can be updated without duplicating mutable information across collections.

### Embedded Timeline Snapshots

Previous and updated field values are embedded within timeline records.

This preserves relevant historical changes without requiring a complete copy of the associated CRM document.

### Monetary Values

Decimal128 is used for deal monetary values.

Expected revenue is derived dynamically instead of being stored as a redundant database field.

The application assumes a consistent organizational currency.

### Dynamic Activity Status

OVERDUE activity status is calculated dynamically using the current time and due date.

This avoids unnecessary database writes and eliminates the requirement for scheduled overdue-status updates.

### Independent Reporting Hierarchy

Reporting relationships are maintained through managerId rather than being directly coupled to role definitions.

This supports nested reporting structures and flexible role assignments.

### Direct Customer Creation

Customers can exist without an original lead.

The leadId field is nullable, and a partial unique index prevents duplicate conversion of existing leads.

### Independent Deal Ownership

Initial deal ownership matches customer ownership.

Subsequent authorized deal reassignment can change deal ownership independently.

### Activity Relationships

Every activity is associated with a related lead, customer, deal or user.

A polymorphic reference is used instead of maintaining separate activity collections for each entity type.

### Reporting Assumptions

Reports reflect current ownership and record status.

Date-range filters use UTC date boundaries.

Report date filters are based on record creation dates rather than historical ownership or closure snapshots.

Total revenue is calculated from WON deals.

Expected revenue is calculated from open deals.

### Application Scope

The database is designed for a single organization.

Multi-tenant database isolation, historical reporting warehouses and immutable compliance audit storage are outside the current scope.

---

## 15. Conclusion

The MongoDB database design focuses on maintainability, security, data consistency and efficient database operations.

Separate RBAC collections provide flexible authorization, while resource-level filters restrict access to individual CRM records.

Compound indexes, unique indexes, partial unique indexes, TTL indexes, connection pooling and aggregation pipelines support efficient authentication, CRM operations and sales reporting.

MongoDB transactions maintain consistency during important multi-document business operations.