# CRM Sales Management System

## 1. Project Overview

The CRM Sales Management System is a RESTful backend application designed to manage the complete sales lifecycle, from lead generation and qualification to customer conversion, deal management and deal closure.

The application implements secure authentication, database-driven Role-Based Access Control (RBAC), resource-level authorization, sales activity management, timeline tracking and sales analytics.

The project follows a modular architecture with separation of business logic, database operations, request validation and HTTP request handling.

### Live Deployment

- Backend: https://crm.thecalmspace.in/
- Swagger Documentation: https://crm.thecalmspace.in/api-docs

---

## 2. Technologies Used

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| TypeScript | Type safety and maintainability |
| MongoDB | Database |
| Mongoose | Database modelling and querying |
| Zod | Request validation |
| JWT | Access token authentication |
| bcrypt | Password hashing |
| Swagger / OpenAPI | API documentation |
| Helmet | HTTP security headers |
| CORS | Cross-origin resource sharing |
| npm | Package management |

---

## 3. Installation Steps

Clone the repository:

```bash
git clone <repository-url>
```

Navigate to the project directory:

```bash
cd crm-sales-management
```

Install dependencies:

```bash
npm install
```

Create the environment configuration file:

```bash
cp .env.example .env
```

Configure the required environment variables before starting the application.

---

## 4. Environment Variables

| Variable | Description |
|---|---|
| PORT | Application port, default 3010 |
| NODE_ENV | Application environment |
| MONGODB_URI | MongoDB connection string |
| JWT_ACCESS_SECRET | JWT signing secret, minimum 32 characters |
| JWT_ACCESS_EXPIRY | Access token lifetime, default 15m |
| REFRESH_TOKEN_EXPIRY_DAYS | Refresh token lifetime, default 7 days |
| CLIENT_ORIGIN | Allowed client origin |
| DB_MAX_POOL_SIZE | Maximum database connection pool size |
| DB_MIN_POOL_SIZE | Minimum database connection pool size |
| ADMIN_NAME | Initial administrator name |
| ADMIN_EMAIL | Initial administrator email |
| ADMIN_PHONE | Initial administrator phone |
| ADMIN_PASSWORD | Initial administrator password |

Sensitive credentials must be configured through environment variables.

The actual `.env` file, database credentials, JWT secrets and administrator passwords must not be committed to version control.

---

## 5. Database Setup

The application uses MongoDB with Mongoose for schema definition, relationship management, validation and database operations.

MongoDB Atlas or a MongoDB replica set supporting multi-document transactions is required.

After configuring the MongoDB connection string and administrator credentials, execute:

```bash
npm run seed
```

The seed operation initializes:

- Default user roles.
- Application permissions.
- Role-permission mappings.
- Initial administrator account.
- Administrator role mapping.

The seed operation is designed to prevent duplicate role and permission records when executed multiple times.

The seed is additive and does not automatically remove obsolete permission grants.

Database connection pooling is configured to reuse database connections efficiently.

The application establishes its database connection before accepting HTTP requests.

---

## 6. Running the Server

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

### Local Application URL

http://localhost:3010

### Local Swagger Documentation

http://localhost:3010/api-docs

Swagger uses a relative API server URL (`/api`), allowing the same configuration to work in both development and production environments.

The Swagger YAML files must be available relative to the application's working directory.

---

## 7. Authentication Mechanism

The application implements JWT-based authentication using short-lived access tokens and opaque refresh tokens.

### Access Tokens

- Access tokens are signed using the HS256 algorithm.
- Access tokens have a short expiration period.
- Protected APIs require a valid access token.
- Tokens are verified through authentication middleware.
- Current user status, session validity and permissions are verified during protected requests.

Access tokens are supplied through the Authorization header:

```http
Authorization: Bearer <access_token>
```

### Refresh Tokens

- Refresh tokens are generated using cryptographically secure random values.
- Refresh tokens are stored as SHA-256 hashes in MongoDB.
- Refresh tokens are delivered through HTTP-only cookies.
- Refresh tokens are rotated after successful refresh requests.
- Token family tracking is implemented for session management.
- Refresh token reuse detection supports revocation of compromised token families.
- Expired refresh tokens are automatically removed through a MongoDB TTL index.
- Refresh token cookies use the Secure attribute in production.

### Password Security

Passwords are hashed using bcrypt before being stored in the database.

Passwords and refresh token hashes are never returned in API responses.

### Logout

Logout revokes the associated refresh token family and clears the refresh token cookie.

### Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/login | Authenticate user |
| POST | /api/auth/refresh | Refresh access token |
| GET | /api/auth/me | Retrieve current user profile |
| POST | /api/auth/logout | Revoke session |

---

## 8. User Roles and Permissions

The application implements database-driven Role-Based Access Control instead of relying exclusively on hardcoded role checks.

The RBAC implementation uses separate collections:

- Users
- Roles
- Permissions
- User Roles
- Role Permissions

Users can be associated with multiple roles, and roles can contain multiple permissions.

Operation-level permissions determine which actions a user can perform.

Resource-level permissions determine which records a user can access.

### Admin

- Manage CRM users.
- Activate and deactivate users.
- Access CRM records across the organization.
- Create, update, assign and reassign leads.
- Convert qualified leads.
- Manage customers and deals.
- Manage sales activities.
- Access timeline records.
- Access organization-wide sales reports.
- Delete eligible users, leads, customers and activities.

### Sales Manager

- Access team-level leads, customers and deals.
- Assign and reassign leads within the reporting hierarchy.
- Create, view and update team customers.
- Create and manage team deals.
- Assign and reassign team deals.
- Monitor team activities.
- Access team timeline records.
- Access team performance and sales analytics.

### Sales Executive

- Create and manage assigned leads.
- Convert assigned qualified leads.
- Create and manage assigned customers.
- Create and manage assigned deals.
- Create notes, activities and follow-ups.
- Complete assigned activities.
- Access permitted timeline records.

### Permission Matrix

| Operation | Admin | Sales Manager | Sales Executive |
|---|---|---|---|
| User management | All | No | No |
| View leads | All | Team | Own |
| Create and update leads | All | No | Own |
| Assign and reassign leads | All | Team | No |
| Convert qualified leads | All | No | Own |
| Create, view and update customers | All | Team | Own |
| Create, view and update deals | All | Team | Own |
| Change deal stage | All | Team | Own |
| Assign and reassign deals | All | Team | No |
| View activities | All | Team | Own |
| Create and update activities | All | No | Own |
| Complete activities | All | No | Own |
| View timeline | All | Team | Own |
| Sales reports | All | Team | No |
| Delete users | Yes | No | No |
| Delete leads | Yes | No | No |
| Delete customers | Yes | No | No |
| Delete activities | Yes | No | No |
| Delete deals | No endpoint | No endpoint | No endpoint |

Deletion operations are subject to applicable business validations.

### Resource-Level Authorization

The application implements three resource access scopes:

| Scope | Description |
|---|---|
| ALL | Access records across the organization |
| TEAM | Access records within the reporting hierarchy |
| OWN | Access records assigned to the authenticated user |

The reporting hierarchy is maintained independently of role definitions using the `managerId` field.

MongoDB `$graphLookup` is used to retrieve nested subordinates.

Resource-level authorization filters are applied directly to database queries.

Client-provided filters are combined with mandatory authorization filters to prevent unauthorized access.

---

## 9. API Documentation

The application provides interactive API documentation using Swagger and OpenAPI.

### Live Swagger Documentation

https://crm.thecalmspace.in/api-docs

### API Modules

| Module | Base Endpoint |
|---|---|
| Authentication | /api/auth |
| User Management | /api/users |
| Lead Management | /api/leads |
| Customer Management | /api/customers |
| Deal Management | /api/deals |
| Sales Activities | /api/activities |
| Timeline | /api/timeline |
| Sales Reports | /api/reports |

Swagger documentation includes:

- Authentication requirements.
- Request parameters.
- Request bodies.
- Response schemas.
- Error responses.
- Protected routes.
- Filtering and pagination parameters.

### Testing Protected APIs

1. Open Swagger UI.
2. Execute the login endpoint using valid credentials.
3. Copy the access token from the response.
4. Click the Authorize button.
5. Enter the access token.
6. Execute the required protected API.

Refresh token cookies are handled by the browser.

### Sample Login Request

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "admin@example.com",
  "password": "<configured-password>"
}
```

### Sample Login Response

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "CRM Administrator",
      "email": "admin@example.com",
      "roles": ["ADMIN"]
    },
    "accessToken": "<access_token>"
  }
}
```

### Sample Protected API Request

```http
GET /api/leads?status=QUALIFIED&page=1&limit=10
Authorization: Bearer <access_token>
```

### Sample Success Response

```json
{
  "success": true,
  "message": "Leads fetched successfully",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0
  }
}
```

### Sample Error Response

```json
{
  "success": false,
  "message": "Lead not found"
}
```

---

## 10. Important Business Rules and Assumptions

Where the assignment does not explicitly define business rules, permissions or implementation behaviour, the following decisions have been made to maintain security, data integrity and consistency.

### 10.1 User Registration and Management

Public user registration is not permitted.

Only administrators can create, update, activate, deactivate and delete users through the user management APIs, subject to applicable business validations.

This prevents unauthorized users from registering themselves or obtaining elevated privileges.

### 10.2 Role and Permission Management

The application uses database-backed RBAC with separate user-role and role-permission mappings.

Permissions are not exclusively hardcoded against role names.

This allows additional roles and permissions to be introduced without redesigning the database.

Business-specific eligibility checks, such as assigning leads to active Sales Executives, are enforced separately.

### 10.3 Reporting Hierarchy

The assignment does not explicitly define how the reporting hierarchy should be maintained.

The reporting hierarchy is implemented independently of role definitions through the `managerId` field.

Sales Managers can access records assigned to themselves and users within their reporting hierarchy, including nested subordinates.

MongoDB `$graphLookup` is used to resolve the reporting hierarchy.

### 10.4 Customer Creation and Update Permissions

The assignment does not explicitly define customer creation and update permissions for Sales Managers.

To support team-level customer management, Sales Managers are permitted to create, view and update customers within their reporting hierarchy.

Sales Executives can create and manage their own customers.

Customer deletion remains restricted to Admin users.

All operations are enforced through database-backed RBAC and resource-level authorization.

### 10.5 Customer Deletion Policy

The assignment does not explicitly specify which roles are permitted to delete customers.

Following the principle of least privilege, customer deletion is restricted to Admin users.

Customers associated with original leads, deals or activities cannot be deleted to maintain referential integrity.

Such customers can instead be marked as inactive.

### 10.6 Direct Customer Creation

The application supports two methods of customer creation:

- Conversion of a qualified lead into a customer.
- Direct customer creation without an existing lead.

Customers created through lead conversion retain their original lead reference.

For directly created customers, the original lead reference remains null.

### 10.7 Lead Deletion Policy

Lead deletion is restricted to Admin users.

Converted leads and leads associated with customers, deals or activities cannot be deleted.

This prevents the removal of records required to maintain relationships across the sales lifecycle.

### 10.8 Lead Assignment Policy

Only Admin users and Sales Managers with appropriate permissions can assign or reassign leads to other users.

Sales Managers can assign leads only within their permitted reporting hierarchy.

Sales Executives creating leads are automatically assigned ownership of those leads.

Only active users with the Sales Executive role are eligible for lead assignment.

Administrators can create leads without immediately assigning them to a sales executive.

### 10.9 Lead Conversion Policy

Only leads with QUALIFIED status can be converted.

A lead can be converted only once.

The conversion process performs the following operations:

- Create a customer.
- Create an initial deal.
- Maintain the original lead reference.
- Update the lead status to CONVERTED.
- Record appropriate timeline events.

All operations are performed within a MongoDB transaction.

If any operation fails, the transaction is rolled back to prevent partial conversion or inconsistent data.

A partial unique index on the customer lead reference provides additional protection against duplicate conversion.

### 10.10 Deal Creation and Management

Admin users, Sales Managers and Sales Executives can create and manage deals within their respective access scopes.

A deal must be associated with an existing active customer.

The original lead reference is derived from the associated customer rather than accepted directly from the client.

New deals are initialized in the QUALIFICATION stage.

Initial deal ownership matches customer ownership.

Subsequent authorized deal reassignment can change deal ownership independently.

### 10.11 Deal Deletion Policy

The assignment does not explicitly require a deal deletion endpoint.

Therefore, deal deletion is not exposed through the REST API, including for Admin users.

Active deals that are no longer commercially viable can be marked as LOST with an appropriate reason.

This preserves sales history, reporting accuracy and audit records.

### 10.12 Deal Stage Transition Policy

The sales pipeline contains the following stages:

- QUALIFICATION
- DISCOVERY
- PROPOSAL
- NEGOTIATION
- WON
- LOST

Active deals can move between adjacent active pipeline stages according to defined transition rules.

An active deal can also be marked as LOST when an appropriate reason is provided.

WON and LOST deals are considered closed.

Closed deals cannot be reopened, reassigned or modified through standard deal operations.

The backend enforces these rules independently of the client.

### 10.13 Deal Probability and Monetary Values

Deal value must be greater than zero.

Deal probability must remain between 0 and 100.

When a deal is marked as WON, its probability is automatically set to 100.

When a deal is marked as LOST, its probability is automatically set to 0.

A reason is mandatory when marking a deal as LOST.

Expected closing dates are validated during deal creation and rescheduling.

Expected revenue is calculated by the backend rather than trusted from client input.

Formula:

```text
Expected Revenue = Deal Value × Probability / 100
```

MongoDB Decimal128 is used to store monetary values and avoid binary floating-point precision issues.

Monetary values are returned as decimal strings in API responses.

The application assumes that all monetary values use a consistent organizational currency.

### 10.14 Activity Management Permissions

Sales Executives can create, view, update and complete activities assigned to themselves.

Sales Managers can monitor activities within their reporting hierarchy.

Admin users can manage activities across the organization.

Activity deletion is restricted to Admin users to prevent unauthorized removal of sales activity records.

### 10.15 Activity Status and Follow-up Policy

The application supports the following activity types:

- CALL
- EMAIL
- MEETING
- DEMO
- FOLLOW_UP
- REMINDER
- NOTE

The database stores PENDING and COMPLETED activity statuses.

OVERDUE status is calculated dynamically when an incomplete activity has passed its due date.

This avoids the need for scheduled background jobs to update overdue records.

Notes are considered completed when created and do not require a due date.

Other activity types require a valid future due date during creation.

Completed activities cannot be modified or reopened through standard activity operations.

Activities reference a related lead, customer, deal or user.

### 10.16 Timeline and Audit History

Important CRM operations are recorded in the timeline, including:

- Lead creation.
- Lead assignment and reassignment.
- Lead status changes.
- Lead priority changes.
- Customer creation.
- Lead conversion.
- Deal creation.
- Deal assignment.
- Deal stage changes.
- Deal closure.
- Note creation.
- Follow-up creation and completion.
- Activity deletion.

Timeline records contain:

- Action.
- Entity type.
- Entity ID.
- Responsible user.
- Previous value where applicable.
- New value where applicable.
- Timestamp.

Timeline access is subject to the authorization scope of the associated entity.

No independent timeline modification or deletion API is exposed.

When an eligible lead or customer is permanently deleted, its associated timeline records are also removed.

Activity deletion events are retained in the timeline of the related entity.

The timeline is designed as operational CRM history rather than an immutable compliance audit log.

### 10.17 Sales Reporting Assumptions

The application provides the following reporting endpoints:

```http
GET /api/reports/dashboard
GET /api/reports/pipeline
GET /api/reports/team-performance
```

Total revenue represents the combined monetary value of WON deals.

Expected revenue represents the probability-weighted value of open deals.

Closed deals are excluded from expected revenue calculations to prevent double counting.

Lead conversion rate is calculated as:

```text
Conversion Rate = (Converted Leads / Total Leads) × 100
```

When no leads exist, the conversion rate is returned as zero.

Sales reports reflect current record ownership and status rather than historical ownership snapshots.

Report date filters are based on record creation dates.

Team performance reports include active users within the authorized scope, including users without sales records.

### 10.18 Pagination and Search Policy

List APIs implement server-side pagination.

The default page size is 10, and the maximum page size is 100.

Search, sorting and filtering are performed at the database level.

Multiple filters can be combined within a single request.

Client-provided filters are combined with mandatory resource-level authorization filters.

A user cannot bypass authorization by modifying search parameters or supplying another user's ID.

Date-range filtering uses UTC date boundaries.

### 10.19 Authentication and Session Policy

The application uses short-lived JWT access tokens and rotating opaque refresh tokens.

Refresh tokens are stored as hashes in MongoDB and delivered through HTTP-only cookies.

Refresh sessions have a configured absolute lifetime.

Refresh token reuse detection supports revocation of compromised token families.

Session management is implemented without requiring a separate Redis dependency.

Logout revokes the associated session.

User status, session validity and current permissions are verified during protected requests.

The intended login response contains essential user information and the access token.

Detailed profile and permission information can be retrieved through the current-user API.

### 10.20 Application Scope

The application is designed for a single organization.

The following features are outside the current scope:

- Multi-tenant organization management.
- Frontend development.
- Email notifications.
- Scheduled background processing.

Swagger UI is provided for API documentation, interaction and manual testing.

---

## 11. Database Design and Indexing Decisions

### Database Collections

| Collection | Responsibility |
|---|---|
| users | User accounts and reporting hierarchy |
| roles | Role definitions |
| permissions | Permission definitions |
| user_roles | User-role mappings |
| role_permissions | Role-permission mappings |
| refresh_tokens | Authentication sessions |
| leads | Lead information |
| customers | Customer information |
| deals | Sales opportunities |
| activities | Sales activities and follow-ups |
| timeline_logs | CRM event history |

### Database Relationships

| Relationship | Implementation |
|---|---|
| User to Manager | Self-reference through managerId |
| User to Roles | Many-to-many through user_roles |
| Role to Permissions | Many-to-many through role_permissions |
| User to Leads | One-to-many |
| User to Customers | One-to-many |
| User to Deals | One-to-many |
| User to Activities | One-to-many |
| Lead to Customer | Optional unique original lead reference |
| Customer to Deals | One-to-many through customerId |
| Lead to Deals | Optional original lead reference |
| Activity to Related Entity | Polymorphic entity type and entity ID |
| Timeline to Related Entity | Entity type and entity ID |

### Reference-Based Data Modelling

MongoDB references are used for independently managed entities such as users, leads, customers and deals.

This avoids unnecessary duplication of mutable information and maintains relationships between collections.

Embedded documents are used for previous and new values within timeline records to preserve relevant event information.

### Indexing Strategy

Indexes are defined based on frequently queried fields, relationship lookups, filtering conditions and sorting requirements.

| Collection | Main Indexed Fields |
|---|---|
| Users | email, managerId, isActive, createdAt |
| Roles | name |
| Permissions | name |
| User Roles | userId, roleId |
| Role Permissions | roleId, permissionId |
| Leads | assignedTo, status, source, createdAt |
| Customers | email, leadId, assignedTo, status, createdAt |
| Deals | customerId, leadId, assignedTo, stage, expectedClosingDate, closedAt, createdAt |
| Activities | assignedTo, status, dueDate, relatedEntityType, relatedEntityId, createdAt |
| Timeline | entityType, entityId, performedBy, action, createdAt |
| Refresh Tokens | tokenHash, userId, familyId, expiresAt |

### Unique Indexes

Unique indexes are used to prevent duplicate records where required.

Examples include:

- User email.
- Role name.
- Permission name.
- User-role mapping.
- Role-permission mapping.
- Refresh token hash.

### Compound Indexes

Compound indexes are used to support frequently executed queries involving multiple filtering and sorting conditions.

Examples include:

```javascript
{ assignedTo: 1, status: 1, createdAt: -1 }
```

```javascript
{ assignedTo: 1, stage: 1 }
```

```javascript
{ assignedTo: 1, status: 1, dueDate: 1 }
```

```javascript
{ entityType: 1, entityId: 1, createdAt: -1 }
```

### Partial Unique Index

A partial unique index is used on the customer lead reference.

This prevents multiple customers from being created through conversion of the same lead while allowing multiple directly created customers with null lead references.

### TTL Index

A TTL index is configured on the refresh token expiration field.

MongoDB automatically removes expired refresh token records.

Authentication independently validates token expiration without relying on the timing of TTL cleanup.

### Database Connection Pooling

Mongoose connection pooling is configured to reuse existing database connections instead of establishing a new connection for every API request.

The minimum and maximum connection pool sizes are configurable through environment variables.

### Aggregation Pipelines

MongoDB aggregation pipelines are used for:

- Relationship lookups.
- User-role and role-permission resolution.
- Reporting hierarchy resolution.
- Sales analytics.
- Dashboard statistics.
- Pipeline statistics.
- Team performance reports.
- Paginated data retrieval.

MongoDB `$lookup` is used to retrieve related information without executing individual database queries for every returned record.

MongoDB `$facet` is used where appropriate to retrieve paginated records and total matching record counts within a single aggregation pipeline.

Independent reporting queries are executed concurrently where appropriate.

### Database Transactions

MongoDB transactions are used for multi-collection operations where consistency is important.

Examples include:

- Lead conversion.
- Customer creation with timeline records.
- Deal creation with timeline records.
- Lead assignment changes.
- Deal stage changes.
- Activity creation and completion.
- Refresh token rotation.

Transactions ensure that related writes either complete successfully together or are rolled back.

### Search, Filtering and Pagination

List APIs support server-side search, filtering, sorting and pagination as applicable.

Example:

```http
GET /api/deals?status=OPEN&minValue=100000&maxValue=200000&page=1&limit=10
```

Pagination limits the number of records returned in a single list response.

Indexes support frequently used filtering and sorting conditions.

---

## 12. Validation

Zod is used for backend request validation.

Validation includes:

- Required fields.
- Email format.
- Phone format.
- MongoDB Object IDs.
- Enum values.
- User roles.
- Deal amounts.
- Probability values.
- Date formats.
- Date ranges.
- Pagination parameters.
- Sorting parameters.
- Request body validation.
- Query parameter validation.

Business-specific validations are enforced within the service layer.

These include assignment eligibility, resource ownership, lead conversion eligibility and deal stage transitions.

The backend does not rely on frontend validation.

---
## 13. Security

The application implements the following security practices:

- Secure password hashing using bcrypt, a salted, adaptive slow-hashing
  algorithm designed to resist brute-force and dictionary attacks.
- JWT access token verification.
- Secure opaque refresh tokens.
- Refresh token hashing.
- Refresh token rotation.
- Refresh token reuse detection.
- Session revocation.
- HTTP-only refresh token cookies.
- Secure cookies in production.
- SameSite cookie protection against CSRF.
- Database-backed RBAC.
- Operation-level authorization.
- Resource-level authorization.
- Active user verification.
- Backend request validation using Zod.
- Protection against NoSQL injection through input validation.
- Protection against mass assignment through strict validation schemas.
- Restricted CORS configuration.
- HTTP security headers using Helmet.
- Global API rate limiting.
- Authentication-specific rate limiting for login and refresh endpoints.
- Request payload size limiting (1 MB).
- Centralized error handling.
- Sensitive information protection in API responses and error logs.
- Environment-based secret management.
- Dependency vulnerability scanning and remediation using npm audit.
- For real-world production environments, Vulnerability Assessment and
  Penetration Testing (VAPT) using Burp Suite is recommended to identify
  and remediate security vulnerabilities in accordance with OWASP Top 10
  guidelines. Formal VAPT has not been conducted as part of this assignment.

### Deployment and Infrastructure Security

- Application deployed on a Virtual Private Server (VPS).
- Nginx configured as a reverse proxy for the Express application.
- SSL/TLS encryption for secure HTTPS communication.
- Trusted proxy configuration for accurate client IP identification
  and IP-based rate limiting.
- Secure production environment configuration.
- Process management using PM2.

Authorization is enforced at the backend and database query level rather than relying on client-side restrictions.

Passwords, refresh token hashes, database credentials and internal stack traces are excluded from API responses.

---

## 14. Error Handling

The application implements centralized error handling to maintain consistent API responses.

| Status Code | Description |
|---|---|
| 400 | Invalid request or business input |
| 401 | Authentication required or invalid session |
| 403 | Insufficient permissions |
| 404 | Resource not found or outside accessible scope |
| 409 | Duplicate data or conflicting operation |
| 422 | Request validation failed |
| 500 | Unexpected server or database error |

Example validation error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

Unexpected server errors return a generic error message to prevent exposure of internal implementation details.

---

## 15. API Testing

Swagger UI is used for manual API testing.

Important testing scenarios include:

- User authentication.
- Refresh token rotation.
- Session revocation.
- User management.
- Role-based authorization.
- Resource-level authorization.
- Lead creation and assignment.
- Lead conversion.
- Customer management.
- Deal management.
- Deal stage transitions.
- Activity management.
- Timeline retrieval.
- Search and multiple filters.
- Pagination and sorting.
- Dashboard statistics.
- Sales pipeline statistics.
- Team performance reports.

Dashboard, sales pipeline and team performance responses have been checked for consistency during development.

Final deployed API and edge-case verification should be completed before submission.

---

## 16. Conclusion

The CRM Sales Management System demonstrates a modular backend architecture with secure authentication, flexible database-backed RBAC, resource-level authorization, transactional business operations, database optimization and documented REST APIs.

The implementation focuses on security, data integrity, maintainability and efficient database operations while supporting the complete CRM sales lifecycle.