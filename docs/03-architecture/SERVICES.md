# Services Specification

## Service Catalog

| Service         | Bounded Context   | Database           | Responsibilities                                        |
| --------------- | ----------------- | ------------------ | ------------------------------------------------------- |
| `gateway`       | Edge Routing      | None               | Auth validation, Rate limiting, Proxying                |
| `identity`      | AuthN & Users     | `identity_db`      | User accounts, JWT, Sessions, JWKS                      |
| `org`           | HR & Org          | `org_db`           | Employees, Departments, Project Assignments             |
| `sales`         | CRM & Contracts   | `sales_db`         | Leads, Quotes, Contracts, Customer Activation           |
| `projects`      | Core Operations   | `projects_db`      | Projects, Units, Rooms, Stages, Reports, 3D mapping     |
| `procurement`   | Purchasing        | `procurement_db`   | Purchase Requests, Supplier Quotes (No inventory)       |
| `finance`       | Accounting        | `finance_db`       | General Ledger, Invoices, ETA Integration, Double-entry |
| `support`       | Customer Service  | `support_db`       | Tickets, Warranty, Maintenance, Handover                |
| `notifications` | Messaging         | `notifications_db` | Push (FCM/APNs), Email, SMS delivery log                |
| `media`         | Files & Rendering | `media_db`         | S3 uploads, Signed URLs, PDF rendering                  |
| `reporting`     | Analytics         | `reporting_db`     | Read models, Executive Dashboard                        |
