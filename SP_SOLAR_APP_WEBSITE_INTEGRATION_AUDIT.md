# SP Solar Solutions — Complete Mobile App & Admin Website Integration Audit

**Audit Date:** 2026-12-21  
**Audit Type:** Read-Only Inspection & Database Readiness Audit  
**Projects Inspected:**
- **Mobile App (`SNP_solar`):** `C:\develpment_charan\SNP_solar` (Expo / React Native 0.86.3, React 19.2.3, TypeScript ~6.0.3)
- **Admin Website (`spsolar_website`):** `C:\develpment_charan\spsolar_website` (React 19.3.1, Vite 8.3.4, Tailwind CSS 4.3.3, React Router 7.18.4, TypeScript ~6.0.3)

> **Important:** No application source code, data models, types, or statuses were modified during this audit. This document records the current state of both apps before backend and database development begins.

---

## 1. Executive Summary

Both applications are **clean, well-structured frontend prototypes** that pass TypeScript and lint checks with zero errors. The Admin Website was already enriched across Phases 1–10 to adopt the mobile app's core concepts (customers, solar installations, 6-status tickets, 4-state technician availability, structured report attachments, lead feedback/replies, and team metrics).

However, **both apps currently run on completely separate, disconnected mock data** (`services/shared/operationsStore.ts` in memory on mobile; React Context + `sessionStorage` on web). They cannot be connected to a single database without resolving several **critical integration mismatches**:

1. **Different IDs, names, and locations** across mock records (`cus_demo_001` Sunita Sharma / Bengaluru on mobile vs. `cus_001` / Hyderabad on web; `tech_1` Arun Kumar vs. `tech_01` Arjun S; `sp_1` Priya Deshmukh vs. `usr_sales_01` Ananya Verma).
2. **Different enum casing and extra values** (mobile uses `UPPER_SNAKE_CASE` like `AWAITING_ADMIN_REVIEW`, `OFF_DUTY`, `CONVERTED`; web uses `lowercase_snake_case` like `awaiting_review`, `unavailable`, `won`, plus extra legacy statuses).
3. **Different field names and shapes** on tickets, leads, reports, and notifications (`phoneNumber` vs. `phone`/`contactNumber`, `technician` object vs. `assignedTechnician` string name, `TechnicianDailyReport` vs. `DailyWorkReport` vs. `ReportItem`).
4. **Plaintext demo login details** exist on both sides (`services/auth/mockCredentials.ts` on mobile; `demoLogin` on web). These must **never** be used in a production database; real passwords must be hashed on the server.
5. **No real file storage or backend auth**: images use local device URIs or mock URLs, and notifications are either customer-scoped (`Notification` on mobile) or derived locally (`AdminNotification` on web).

**Overall Database Readiness:** **Moderately Ready (Needs Canonical Schema & API Contract First).** The domain models already align conceptually, so unifying them into one shared database schema and REST/RPC API is straightforward once the mismatches listed below are standardized.

---

## 2. Mobile App Feature Audit (`C:\develpment_charan\SNP_solar`)

The mobile app is **Customer, Technician, and Salesperson only** (`MobileUserRole = 'CUSTOMER' | 'TECHNICIAN' | 'SALESPERSON'` in `types/auth.ts`). The Admin portal was intentionally removed from mobile.

### A. Customer Portal (`app/(customer)/`)

| Feature | Screen / Service | Status | Notes |
|---|---|---|---|
| Login / Role Select | `app/(auth)/select-role.tsx`, `app/(auth)/login.tsx`, `services/auth/authService.ts` | Working (Demo) | Uses `DEMO_USER_ACCOUNTS` (`services/auth/mockCredentials.ts`). Session saved via `expo-secure-store` (or `localStorage` on web). |
| Customer Home | `app/(customer)/index.tsx` | Working | Shows service metrics, active ticket status, quick action to raise issue. |
| Customer Profile | `app/(customer)/profile.tsx` | Working | Displays customer contact, address, and installation details. Editing profile requires backend. |
| Tickets List | `app/(customer)/tickets/index.tsx`, `services/tickets/ticketService.ts` | Working | Lists customer's own tickets with status filtering. |
| Ticket Details | `app/(customer)/tickets/[id]/index.tsx` | Working | Shows issue category, description, images (`TicketImage`), status timeline (`updates`), assigned technician, resolution, and feedback. |
| Raise New Issue | `app/(customer)/raise-issue.tsx`, `app/(customer)/tickets/new.tsx` | Working (Local) | Creates ticket with `installationId`, `category`, `description`, and local `imageUris` (`expo-image-picker`). |
| Image Uploads | `services/media/imageService.ts` | Partially Working | Picks local device images; no cloud/S3 upload endpoint yet. |
| Notifications & Alerts | `app/(customer)/notifications.tsx`, `services/notifications/notificationService.ts` | Working (Local) | Customer-scoped `Notification` records with `isRead` toggle. |
| Customer Feedback | `app/(customer)/tickets/[id]/feedback.tsx`, `services/feedback/feedbackService.ts` | Working (Local) | Submits `rating` (1–5), `categories`, `comment`, `technicianPunctuality`, `workQuality` after resolution. |

### B. Technician Portal (`app/(technician)/`)

| Feature | Screen / Service | Status | Notes |
|---|---|---|---|
| Login | `app/(auth)/login.tsx` | Working (Demo) | Demo accounts: `technician` / `Tech@2026`, `tech2` / `Tech@2026`. |
| Home Dashboard | `app/(technician)/index.tsx`, `services/technician/technicianService.ts` | Working | Shows `TechnicianDashboardSummary` counts & recent activity. |
| Assigned Jobs & Filters | `app/(technician)/jobs/index.tsx` | Working | Filters assigned tickets by status. |
| Job / Ticket Details | `app/(technician)/jobs/[id].tsx` | Working | Shows customer contact, installation info, issue images, and work update controls. |
| Status Updates & Repair Submission | `services/technician/technicianService.ts` | Working (Local) | Transitions `ASSIGNED → IN_PROGRESS → AWAITING_ADMIN_REVIEW` with `StagedRepairPhoto` (`BEFORE_REPAIR`, `AFTER_REPAIR`), `repairNotes`, `rootCause`, `partsReplaced`. |
| Daily Work Reports List | `app/(technician)/reports/index.tsx` | Working | Lists technician's `TechnicianDailyReport` items. |
| New Daily Work Report | `app/(technician)/reports/new.tsx` | Working (Local) | Submits `date`, `ticketIds`/`ticketNumbers`, `workCompleted`, `pendingWork`, `problemsEncountered`, `additionalNotes`, `totalJobsCompleted`, `hoursSpent`, `status`, and `attachments`. |
| Report Details | `app/(technician)/reports/[id].tsx` | Working | Displays full report and attachments. **Note:** No `adminReviewStatus` field exists on `TechnicianDailyReport` yet. |
| Profile | `app/(technician)/profile.tsx` | Working | Displays `TechnicianProfile` (zone, specialization, rating, capacity, availability). |

### C. Salesperson Portal (`app/(salesperson)/`)

| Feature | Screen / Service | Status | Notes |
|---|---|---|---|
| Login | `app/(auth)/login.tsx` | Working (Demo) | Demo account: `salesperson` / `Sales@2026`. |
| Home Dashboard | `app/(salesperson)/index.tsx`, `services/salesperson/salespersonService.ts` | Working | Shows `SalespersonDashboardSummary` lead counts & unread Admin feedback count. |
| Leads List | `app/(salesperson)/leads/index.tsx` | Working | Lists salesperson's assigned `CustomerLead` records. |
| Add Lead | `app/(salesperson)/add-lead.tsx` | Working (Local) | Creates lead via `CreateLeadPayload` with duplicate warning flag. |
| Lead Details & Edit | `app/(salesperson)/leads/[id].tsx` | Working (Local) | Displays requirements, capacity, estimated value, status, activities, follow-ups, and edit form. |
| Admin Feedback & Reply | `app/(salesperson)/leads/[id].tsx` | Working (Local) | Reads `adminFeedback` entries and submits `salespersonReply` with `repliedAt`. |
| Profile | `app/(salesperson)/profile.tsx` | Working | Shows `SalespersonProfile` (territory, account status, monthly revenue/target). |
| Salesperson Daily Reports | — | Not Implemented | Salesperson portal has **no daily report submission screens**, even though the Admin website supports salesperson daily reports. |

**Workflow check:**
- **Technician flow:** Receive `ASSIGNED` job → Start (`IN_PROGRESS`) → Upload `BEFORE_REPAIR` / `AFTER_REPAIR` photos & notes → Submit for Admin Review (`AWAITING_ADMIN_REVIEW`) → File `TechnicianDailyReport`.
- **Salesperson flow:** Add lead (`NEW`) → Follow up (`CONTACTED` / `FOLLOW_UP`) → Qualify (`QUALIFIED`) → Survey/Quote (`SITE_SURVEY` / `QUOTED`) → Final (`CONVERTED` / `LOST` / `REJECTED`), with structured `LeadAdminFeedback` ↔ `salespersonReply`.

---

## 3. Admin Website Feature Audit (`C:\develpment_charan\spsolar_website`)

The website is **Admin-only** (`admin@spsolar.in` / `admin123` in `src/mock/data.ts`, enforced by `src/context/AuthContext.tsx` and `src/routes/ProtectedRoute.tsx`). Left sidebar has 7 items: **Dashboard**, **Tickets**, **Customers**, **Technicians**, **Leads**, **Team**, **Reports**. **Notifications Center** is at `/admin/notifications` (via the top-right bell).

| Module | File Path | Status | Key Features Verified |
|---|---|---|---|
| **Login** | `src/pages/auth/LoginPage.tsx` | Working (Demo) | Clean centered card, email/username + password, show/hide toggle, Remember Me (`localStorage` vs. `sessionStorage`). No visible demo creds. |
| **Dashboard** | `src/pages/admin/AdminDashboardPage.tsx` | Working (Live State) | Derives 6-status ticket counts, recent tickets (`?ticket=`), customers/installations summary, technician availability from `useTeam()`, lead counts & estimated pipeline value, recent leads (`?lead=`), pending daily reports, and recent notifications from `useNotifications()`. Zero hardcoded KPI numbers. |
| **Tickets** | `src/pages/admin/AdminTicketsPage.tsx` | Working (Local) | Compact 7-column desktop table (no horizontal scroll), mobile cards, search, status/priority/category/technician filters, sort, Add Ticket, assign/reassign, review/approve/request further work, close ticket, customer & installation card, staged images (`TicketImage[]`), `resolution`, `feedback`, chronological `updates[]` + Admin update form, `?ticket=` deep link. |
| **Customers** | `src/pages/admin/AdminCustomersPage.tsx` | Working (Local) | Compact 7-column desktop table, search, system status filter, Add/Edit Customer, Add/Edit Solar Installation (panel & inverter details, warranty), customer ticket history with `?ticket=` deep link, **Demo Login Details** card (`Not assigned` fallback, show/hide, copy, edit). |
| **Technicians** | `src/pages/admin/AdminTechniciansPage.tsx` | Working (Local) | Compact 5-column desktop table, 3 summary cards, search, 4-state availability filter, specialization filter, service area filter, Add Technician, detail drawer with 4-state availability toggles, live workload breakdown, ticket deep links, live daily reports, active-job warning when marking Off Duty. |
| **Leads** | `src/pages/admin/AdminLeadsPage.tsx` | Working (Local) | Compact 7-column desktop table, search (6 fields), status (`follow_up`, `qualified`, `rejected` included), source & salesperson filters, sort, CSV export, Add/Edit Lead (incl. INR estimated value, inquiry type, remarks), detail drawer with salesperson contact + Team link, structured **Admin Feedback & Salesperson Replies** panel (not chat), activity timeline, `?lead=` deep link. |
| **Team** | `src/pages/admin/AdminTeamPage.tsx` | Working (Local) | Compact 6-column desktop table, role/status/availability filters, sort, Add/Edit Team Member (technician: specialization, availability, max capacity; salesperson: account status incl. `on_leave`, monthly revenue & target in INR), detail modal with assigned tickets (`?ticket=`), daily reports, assigned leads (`?lead=`), **Demo Login Details** card. |
| **Reports** | `src/pages/admin/AdminReportsPage.tsx` | Working (Local) | **Daily Reports only** (Analytics tab removed per request). Compact 6-column desktop table, search, role/status/date filters, sort, detail drawer with separate `workOutcomeStatus` vs. Admin review `status`, structured `attachments` + image lightbox, related tickets deep links, Approve & Request Changes modals. |
| **Notifications** | `src/components/layout/NotificationDropdown.tsx`, `src/pages/admin/AdminNotificationsPage.tsx`, `src/context/NotificationProvider.tsx` | Working (Local) | Deterministic IDs derived from live `tickets`, `leads`, and `reports` (`ticket_raised`, `ticket_assigned`, `ticket_review`, `lead_new`, `lead_feedback`, `report_submitted`). `readIds`/`dismissedIds` persisted in `sessionStorage` (`sp_solar_notifications_state`). Unread badge, mark read, mark all read, clear, deep links. |
| **Legacy Messaging** | `src/context/MessageProvider.tsx` | Preserved (Unused UI) | Kept mounted in `App.tsx` because `scripts/integration-test.ts` section 6 asserts on it. `/admin/messages` redirects to `/admin/dashboard`. |

---

## 4. Mobile App vs. Admin Website Comparison

| Feature | Mobile App (`SNP_solar`) | Admin Website (`spsolar_website`) | Match | Notes / Action Needed |
|---|---|---|---|---|
| **Auth Roles** | `CUSTOMER`, `TECHNICIAN`, `SALESPERSON` | `admin` only (`AuthContext.tsx`) | Match (Design) | Shared auth server must issue role-scoped JWTs (`ADMIN`, `CUSTOMER`, `TECHNICIAN`, `SALESPERSON`). |
| **Demo Credentials** | Hardcoded in `services/auth/mockCredentials.ts` | Admin in `src/mock/data.ts`; optional `demoLogin` on customers/team | Mismatch | Different accounts/passwords. Replace both with hashed server-side auth. |
| **Customer Profile** | `Customer` (`phoneNumber`, `address: CustomerAddress`) | `Customer` (`phoneNumber`, `address: CustomerAddress`) | Match | Field names match; mock IDs/records differ. |
| **Solar Installations** | `SolarInstallation` (`panels`, `inverter`, `status`) | `SolarInstallation` (`panels`, `inverter`, `status`) | Match | Exact structural match. |
| **Ticket Statuses** | `RAISED`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_ADMIN_REVIEW`, `RESOLVED`, `CLOSED` | `open`, `assigned`, `in_progress`, `awaiting_review`, `resolved`, `closed` (+ legacy `pending_approval`, `cancelled`) | Mismatch (Casing + Extra) | Standardize DB enum to mobile's 6 `UPPER_SNAKE_CASE` values. Remove `pending_approval`/`cancelled` or map cleanly via adapters (`src/utils/adapters.ts`). |
| **Ticket Categories** | 7 enums (`INVERTER_FAULT`, `PANEL_DAMAGE`, `GENERATION_DROP`, `WIRING_ELECTRICAL`, `PHYSICAL_STRUCTURE`, `ROUTINE_MAINTENANCE`, `OTHER`) | 4 strings (`Solar Panel`, `Inverter`, `Battery`, `Monitoring System`) | Mismatch | Website lacks `Battery` equivalent in mobile, and mobile lacks `GENERATION_DROP`, `PHYSICAL_STRUCTURE`, `OTHER` on web. Standardize enum in DB. |
| **Ticket Priority** | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `low`, `medium`, `high`, `urgent` | Mismatch (Casing) | Standardize to `UPPER_SNAKE_CASE`. |
| **Ticket Assignee** | `technician?: Technician \| null` (object with `id`) | `assignedTechnician?: string` (name string!) | Mismatch (Critical) | **Must link by `technician_id` foreign key**, never by display name string. |
| **Ticket Images** | `TicketImage[]` (`stage`: `CUSTOMER_ISSUE`, `BEFORE_REPAIR`, `AFTER_REPAIR`) | `TicketImage[]` + legacy `repairEvidence` | Partial Match | Use unified `ticket_images` table with `stage`. |
| **Ticket Feedback** | `TicketFeedback` (`rating`, `comment`, `technicianPunctuality`, `workQuality`) | `TicketFeedback` (same shape) | Match | Exact structural match. |
| **Technician Availability** | `AVAILABLE`, `ON_SITE`, `BUSY`, `OFF_DUTY` | `available`, `on_site`, `busy`, `unavailable` | Mismatch (Casing + Name) | Map `unavailable` ↔ `OFF_DUTY`; standardize DB to `UPPER_SNAKE_CASE`. |
| **Lead Statuses** | 9 enums (`NEW`, `CONTACTED`, `FOLLOW_UP`, `QUALIFIED`, `SITE_SURVEY`, `QUOTED`, `CONVERTED`, `LOST`, `REJECTED`) | 13 strings (`new`, `contacted`, `follow_up`, `qualified`, `site_visit_scheduled`, `quotation_sent`, `negotiation`, `won`, `lost`, `rejected`, legacy aliases) | Mismatch | Standardize DB enum; decide whether `NEGOTIATION` is added to mobile or collapsed into `QUOTED`. |
| **Lead Source** | `REFERRAL`, `FIELD_VISIT`, `WEBSITE_INQUIRY`, `CAMPAIGN` | Free text (`Website Enquiry`, `Field Sales`, `Referral`, `Walk-in`, `Phone Call`, `Partner`) | Mismatch | Standardize to fixed enum in DB. |
| **Lead Feedback / Reply** | `LeadAdminFeedback` (`adminFeedback`, `salespersonReply`, `repliedAt`) | `LeadAdminFeedback` (exact same shape) | Match | Ready for shared `lead_feedback` table. |
| **Daily Work Reports** | Two models: `TechnicianDailyReport` (technician submits) & `DailyWorkReport` (admin view) | Single `ReportItem` (has both technician & salesperson fields + Admin `status` review) | Mismatch (Critical) | Mobile has **no** Admin review status (`submitted`/`approved`/`changes_requested`) on `TechnicianDailyReport`, and no salesperson daily report UI. |
| **Report Attachments** | `DailyReportAttachment[]` (`uri`, `name`, `mimeType`, `sizeBytes`, `caption`, `addedAt`) | `DailyReportAttachment[]` + legacy `attachedImages: string[]` | Partial Match | Unify into `report_attachments` table with cloud object storage URLs. |
| **Notifications** | Customer-scoped `Notification` (`customerId`, `type`, `title`, `body`, `isRead`) | Admin-derived `AdminNotification` (derived in memory from tickets/leads/reports) | Mismatch | Need one `notifications` table scoped by `recipient_user_id` and `recipient_role`. |

---

## 5. Data Model Comparison (Key Field Differences)

| Entity | Mobile App Field Name | Admin Website Field Name | Conflict |
|---|---|---|---|
| **Customer** | `phoneNumber` | `phoneNumber` | Compatible |
| **Technician** | `phoneNumber`, `serviceZone`, `availability`, `completedJobsCount` | `phone`, `zone`, `status`, `completedTicketsCount` | Needs API mapping or rename |
| **Salesperson** | `phoneNumber`, `territory`, `convertedLeadsCount`, `joinedAt` | `phone`, `salesRegion`, `wonLeadsCount`, `joinedDate` | Needs API mapping or rename |
| **Ticket** | `customerId`, `installationId`, `technician.id` | `customerId?`, `installationId?`, `assignedTechnician` (name string) | FK missing/optional on web |
| **Lead** | `phoneNumber`, `address`, `source`, `salespersonId`, `salespersonName`, `notes` | `contactNumber`, `location`, `leadSource`, `salespersonId?`, `assignedSalesperson`, `notes` | Needs unified names |
| **Daily Report** | `workCompleted`, `ticketIds[]`, `ticketNumbers[]`, `submittedAt`, `status` (outcome) | `activitiesSummary`, `relatedTicketIds[]`, `relatedTicketNumbers[]`, `date`/`submissionTime`, `workOutcomeStatus` + `status` (Admin review) | Two different meanings for `status` |

---

## 6. Status & Enum Comparison

| Domain | Mobile App (`UPPER_SNAKE_CASE`) | Admin Website (`lowercase`) | Recommendation |
|---|---|---|---|
| **Ticket Status** | `RAISED`, `ASSIGNED`, `IN_PROGRESS`, `AWAITING_ADMIN_REVIEW`, `RESOLVED`, `CLOSED` | `open`, `assigned`, `in_progress`, `awaiting_review`, `resolved`, `closed`, `pending_approval`, `cancelled` | Use mobile's 6 values in DB. |
| **Ticket Priority** | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `low`, `medium`, `high`, `urgent` | Use `UPPER_SNAKE_CASE` in DB. |
| **Installation Status** | `ACTIVE`, `UNDER_MAINTENANCE`, `INACTIVE`, `PENDING_INSPECTION` | `ACTIVE`, `UNDER_MAINTENANCE`, `INACTIVE`, `PENDING_INSPECTION` | Already exact match! |
| **Inverter Status** | `ONLINE`, `OFFLINE`, `WARNING` | `ONLINE`, `OFFLINE`, `WARNING` | Already exact match! |
| **Technician Availability** | `AVAILABLE`, `ON_SITE`, `BUSY`, `OFF_DUTY` | `available`, `on_site`, `busy`, `unavailable` | Use mobile's 4 values in DB. |
| **Salesperson Account Status** | `ACTIVE`, `ON_LEAVE`, `INACTIVE` | `active`, `on_leave`, `inactive` | Use `UPPER_SNAKE_CASE` in DB. |
| **Lead Status** | `NEW`, `CONTACTED`, `FOLLOW_UP`, `QUALIFIED`, `SITE_SURVEY`, `QUOTED`, `CONVERTED`, `LOST`, `REJECTED` | `new`, `contacted`, `follow_up`, `qualified`, `site_visit_scheduled`, `quotation_sent`, `negotiation`, `won`, `lost`, `rejected`, legacy aliases | Use mobile's 9 values (+ optional `NEGOTIATION`). |
| **Report Work Outcome** | `COMPLETED`, `IN_PROGRESS`, `FOLLOW_UP_REQUIRED` | `COMPLETED`, `IN_PROGRESS`, `FOLLOW_UP_REQUIRED` | Already exact match! |
| **Report Admin Review** | *(Missing on mobile)* | `submitted`, `approved`, `changes_requested` (`draft`, `under_review`, `rejected`) | Add `review_status` column to shared DB & mobile model. |

---

## 7. Entity Relationship Overview

```mermaid
erDiagram
    USERS ||--o| CUSTOMERS : "role=CUSTOMER"
    USERS ||--o| TECHNICIANS : "role=TECHNICIAN"
    USERS ||--o| SALESPERSONS : "role=SALESPERSON"

    CUSTOMERS ||--o{ SOLAR_INSTALLATIONS : owns
    CUSTOMERS ||--o{ TICKETS : raises
    SOLAR_INSTALLATIONS ||--o{ TICKETS : relates_to
    TECHNICIANS ||--o{ TICKETS : assigned_to

    TICKETS ||--o{ TICKET_IMAGES : has
    TICKETS ||--o{ TICKET_UPDATES : logs
    TICKETS ||--o| TICKET_FEEDBACK : receives

    SALESPERSONS ||--o{ LEADS : manages
    LEADS ||--o{ LEAD_ACTIVITIES : logs
    LEADS ||--o{ LEAD_FEEDBACK : has

    USERS ||--o{ DAILY_WORK_REPORTS : submits
    DAILY_WORK_REPORTS ||--o{ REPORT_ATTACHMENTS : includes
    USERS ||--o{ NOTIFICATIONS : receives
```

---

## 8. Proposed Shared Database Schema (PostgreSQL / Supabase / Firebase-Ready)

| Table | Primary Key | Key Columns | Who Creates | Who Reads | Who Updates |
|---|---|---|---|---|---|
| `users` | `id` (UUID) | `email` (unique), `username` (unique), `password_hash`, `role` (`ADMIN`/`CUSTOMER`/`TECHNICIAN`/`SALESPERSON`), `is_active`, `created_at` | Admin / Seed | Backend Auth | Admin / User (own) |
| `customers` | `id` (UUID) | `user_id` (FK), `name`, `phone`, `email`, `street`, `city`, `state`, `postal_code`, `country`, `created_at` | Admin | Admin, Customer (own), Assigned Tech | Admin, Customer (limited) |
| `solar_installations` | `id` (UUID) | `customer_id` (FK), `system_name`, `capacity_kw`, `installation_date`, `warranty_expiry_date`, `status`, `panel_model`, `panel_count`, `panel_capacity_kw`, `inverter_model`, `inverter_serial`, `inverter_capacity_kw`, `inverter_status` | Admin | Admin, Customer (own), Assigned Tech | Admin |
| `technicians` | `id` (UUID) | `user_id` (FK), `employee_id` (unique), `name`, `phone`, `email`, `specialization`, `service_zone`, `availability`, `employment_status`, `max_capacity`, `rating`, `avg_resolution_hours`, `joined_at` | Admin | Admin, Tech (own), Customer (assigned) | Admin, Tech (`availability`) |
| `salespersons` | `id` (UUID) | `user_id` (FK), `employee_id` (unique), `name`, `phone`, `email`, `territory`, `account_status`, `monthly_revenue_inr`, `monthly_target_inr`, `joined_at` | Admin | Admin, Salesperson (own) | Admin |
| `tickets` | `id` (UUID) | `ticket_number` (unique), `customer_id` (FK), `installation_id` (FK), `assigned_technician_id` (FK nullable), `category`, `title`, `description`, `priority`, `status`, `root_cause`, `resolution_notes`, `parts_replaced` (jsonb/array), timestamps (`created_at`, `updated_at`, `assigned_at`, `resolved_at`, `closed_at`) | Customer, Admin | Admin, Customer (own), Assigned Tech | Admin, Assigned Tech |
| `ticket_images` | `id` (UUID) | `ticket_id` (FK), `storage_url`, `thumbnail_url`, `stage` (`CUSTOMER_ISSUE`/`BEFORE_REPAIR`/`AFTER_REPAIR`), `caption`, `uploaded_by_role`, `uploaded_at` | Customer, Tech | Admin, Customer (own), Assigned Tech | Admin (delete) |
| `ticket_updates` | `id` (UUID) | `ticket_id` (FK), `actor_user_id` (FK), `title`, `message`, `created_at` | Admin, Tech, System | Admin, Customer (own), Assigned Tech | Append-only |
| `ticket_feedback` | `id` (UUID) | `ticket_id` (FK unique), `customer_id` (FK), `rating` (1–5), `punctuality`, `work_quality`, `categories`, `comment`, `created_at` | Customer | Admin, Assigned Tech | Immutable |
| `leads` | `id` (UUID) | `lead_number` (unique), `salesperson_id` (FK), `customer_name`, `phone`, `email`, `city`, `address`, `property_type`, `inquiry_type`, `estimated_capacity_kw`, `estimated_value_inr`, `source`, `status`, `lost_reason`, `notes`, `remarks`, `next_follow_up_date`, `last_follow_up_at`, `created_at`, `updated_at` | Salesperson, Admin | Admin, Assigned Salesperson | Admin, Assigned Salesperson |
| `lead_feedback` | `id` (UUID) | `lead_id` (FK), `admin_user_id` (FK), `message`, `is_read`, `salesperson_reply`, `replied_at`, `created_at` | Admin | Admin, Assigned Salesperson | Salesperson (reply + read) |
| `daily_work_reports` | `id` (UUID) | `report_code` (unique), `employee_user_id` (FK), `employee_role`, `report_date`, `work_summary`, `pending_work`, `problems_encountered`, `notes`, `total_jobs_completed`, `hours_spent`, `work_outcome_status`, `review_status` (`SUBMITTED`/`APPROVED`/`CHANGES_REQUESTED`), `reviewed_by` (FK nullable), `reviewed_at`, `review_feedback`, `related_ticket_ids` (join table preferred), `created_at` | Tech (and Salesperson if added) | Admin, Submitting Employee | Employee (resubmit), Admin (review) |
| `report_attachments` | `id` (UUID) | `report_id` (FK), `storage_url`, `file_name`, `mime_type`, `size_bytes`, `caption`, `added_at` | Tech | Admin, Submitting Employee | Admin |
| `notifications` | `id` (UUID) | `recipient_user_id` (FK), `recipient_role`, `type`, `title`, `body`, `target_route`, `entity_id`, `is_read`, `created_at` | System / Backend Triggers | Recipient only | Recipient (`is_read`) |

---

## 9. Shared Workflow Compatibility Audit

| Workflow | Status Today | Missing Piece for Cross-App Sync |
|---|---|---|
| Customer raises ticket → Admin sees ticket | Conceptual Match | Shared API + cloud image upload for `CUSTOMER_ISSUE` photos. |
| Admin assigns technician → Tech sees job | Partial Mismatch | Web stores `assignedTechnician` name string; must send `assigned_technician_id`. |
| Tech starts & submits repair → Admin reviews | Match | Standardize status enums (`IN_PROGRESS`, `AWAITING_ADMIN_REVIEW`) & `BEFORE_REPAIR`/`AFTER_REPAIR` upload URLs. |
| Admin resolves ticket → Customer gives feedback | Match | Real push/in-app notification trigger when status becomes `RESOLVED`. |
| Tech submits daily report → Admin approves/requests changes | Mismatch | Add `review_status` & `review_feedback` columns to mobile `TechnicianDailyReport` so tech sees Admin's decision. |
| Salesperson creates lead → Admin sees lead | Match | Standardize `lead_source` & `lead_status` enums and `salesperson_id` FK. |
| Admin sends lead feedback → Salesperson replies → Admin sees reply | Match | Exact schema match already! Needs real API + notification trigger. |

---

## 10. Feature Testing Results Summary

Tests run directly in this session:
- **Mobile App (`C:\develpment_charan\SNP_solar`)**:
  - `npm run typecheck` (`tsc --noEmit`): **Passed (0 errors)**
  - `npm run lint` (`expo lint`): **Passed (0 errors)**
- **Admin Website (`C:\develpment_charan\spsolar_website`)**:
  - `npm run lint` (`oxlint`): **Passed (0 warnings, 0 errors, 74 files)**
  - `npm run build` (`tsc -b && vite build`): **Passed (2.86s, `dist/assets/index-CwJbjcl5.js`, `699.22 kB`)**
  - `npm run test` (`scripts/integration-test.ts`): **41 passed, 0 failed**

| Status Category | Count | Details |
|---|---|---|
| **Mobile App features inspected** | 25 | Customer (9), Technician (9), Salesperson (7) |
| **Admin Website features inspected** | 28 | Login, Dashboard, Tickets, Customers, Technicians, Leads, Team, Reports, Notifications, Legacy MessageProvider |
| **Working (Frontend / Local State)** | 44 | All UI flows, search, filters, sorting, drawers, deep links, forms, and state updates verified via code + integration test suite |
| **Partially Working** | 6 | Local image picking (no cloud storage), demo credentials (not synced), notifications (session-only), Admin-only mock auth, `TechnicianDailyReport` missing Admin review status, report attachments stored as mock URIs |
| **Broken** | 0 | No broken builds, lint errors, or failing tests |
| **Missing** | 3 | Salesperson daily report submission screens on mobile; real backend API/auth/storage; `review_status` display on mobile technician reports |
| **Cannot Be Verified (Needs Backend / Device)** | 6 | Real push notifications, cross-device sync, cloud image upload, real password hashing/reset, live multi-user permissions, physical device camera/image-picker testing |

---

## 11. Technical Health Check

- **Mobile App:** Clean TypeScript (`tsc --noEmit` passed) and clean ESLint (`expo lint` passed). Uses `expo-secure-store` for tokens and in-memory `operationsStore` for demo data.
- **Admin Website:** Clean `oxlint` (0 warnings, 0 errors), clean `tsc -b && vite build` (bundle `699.22 kB`), 41/41 integration tests passing. Only standard Vite minified chunk-size notice (>500 kB).
- **Legacy dependency note:** `MessageProvider` remains mounted in `src/App.tsx` solely because `scripts/integration-test.ts` Section 6 tests it.

---

## 12. Conflicts, Mismatches & Critical Database Blockers

**Total Data Model Mismatches:** 11  
**Critical Database Blockers:** 5

1. **[Blocker 1] Inconsistent Entity IDs & Mock Seeds:** Mobile uses `cus_demo_001` / `tech_1` / `sp_1`; website uses `cus_001` / `tech_01` / `usr_sales_01` with different names and cities.
2. **[Blocker 2] Ticket Assignee by Name String:** Website stores `assignedTechnician` as a name string instead of a foreign key `technician_id`.
3. **[Blocker 3] Plaintext Demo Passwords:** Both apps contain plaintext demo login details (`mockCredentials.ts` and `demoLogin`). Production must use hashed passwords (`bcrypt`/`argon2`) inside a dedicated auth service.
4. **[Blocker 4] Daily Report Status Split Missing on Mobile:** Mobile `TechnicianDailyReport` only stores technician work outcome (`COMPLETED` / `IN_PROGRESS` / `FOLLOW_UP_REQUIRED`) and has no `review_status` / `review_feedback` fields for Admin approval.
5. **[Blocker 5] Enum Casing & Extra Legacy Values:** Ticket statuses, priorities, categories, lead statuses, lead sources, and technician availability differ in casing and value sets between mobile and web.

---

## 13. Recommended Fixes (Priority Order)

1. **Create a single shared API contract & canonical enums** using `UPPER_SNAKE_CASE` across all shared tables (`tickets`, `leads`, `technicians`, `salespersons`, `installations`, `reports`).
2. **Replace string-based joins with foreign keys** (`customer_id`, `installation_id`, `assigned_technician_id`, `salesperson_id`, `employee_user_id`).
3. **Stand up backend authentication** (JWT + hashed passwords + role guards) and remove `demoLogin` / `mockCredentials.ts` before launch.
4. **Add `review_status`, `review_feedback`, and `reviewed_at`** to mobile's `TechnicianDailyReport` model and UI.
5. **Configure cloud object storage** (e.g., S3 / Supabase Storage / Firebase Storage) for `ticket_images` and `report_attachments`.
6. **Decide on Salesperson Daily Reports:** either add submission screens to the mobile Salesperson portal or restrict Admin Daily Reports to technicians.
7. **Unify Notifications** into a single backend `notifications` table triggered by real database events, with push notification support (Expo Push / FCM) for mobile.
8. **Use UTC ISO-8601 timestamps everywhere** in the database and API; format to IST (`en-IN`) only in the UI layer.

---

## 14. Final Database Readiness Assessment

| Metric | Value |
|---|---|
| Total features inspected (Mobile App) | 25 |
| Total features inspected (Admin Website) | 28 |
| Working features (local/frontend) | 44 |
| Partially working features | 6 |
| Broken features | 0 |
| Missing features | 3 |
| Features that cannot be verified without backend/device | 6 |
| Data model mismatches | 11 |
| Critical database blockers | 5 |
| **Overall Readiness** | **Ready for Backend Schema Design** (standardize enums, FKs, and auth first; do not connect raw local mock models directly) |
