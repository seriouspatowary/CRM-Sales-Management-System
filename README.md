### Business Rules and Assumptions

The assignment does not explicitly define customer creation
and update permissions for Sales Managers.

To support team-level customer management, Sales Managers
are permitted to create, view, and update customers within
their reporting hierarchy.

Customer deletion remains restricted to Admin users.

All operations are enforced through database-backed RBAC
and resource-level authorization.


### Customer Deletion Policy

The assignment does not explicitly specify which roles
are permitted to delete customers.

Following the principle of least privilege, customer
deletion is restricted to Admin users.

Customers associated with original leads, deals, or
activities cannot be deleted to maintain referential
integrity. Such customers can be marked as inactive.