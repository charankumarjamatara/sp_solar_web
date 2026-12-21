import type { UserRole } from '../theme/tokens';
import type { ComponentType, ReactNode } from 'react';

export interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  phone?: string;
}

export interface DemoCredential {
  email: string;
  username: string;
  password: string;
  role: UserRole;
  user: User;
  description: string;
}

export interface AuthSession {
  user: User;
  token: string;
  rememberMe: boolean;
  loginTime: string;
}

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

/** Mobile-compatible ticket priority enum (for API/adapter mapping). */
export type MobileTicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type TicketStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'awaiting_review'
  | 'resolved'
  | 'closed'
  | 'pending_approval'
  | 'cancelled';

/** Mobile-compatible ticket lifecycle enum. */
export type MobileTicketStatus =
  | 'RAISED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_ADMIN_REVIEW'
  | 'RESOLVED'
  | 'CLOSED';

export type TicketCategory =
  | 'Solar Panel'
  | 'Inverter'
  | 'Battery'
  | 'Monitoring System';

/** Mobile-compatible ticket category enum. */
export type MobileTicketCategory =
  | 'INVERTER_FAULT'
  | 'PANEL_DAMAGE'
  | 'GENERATION_DROP'
  | 'WIRING_ELECTRICAL'
  | 'PHYSICAL_STRUCTURE'
  | 'ROUTINE_MAINTENANCE'
  | 'OTHER';

export type TicketImageStage = 'CUSTOMER_ISSUE' | 'BEFORE_REPAIR' | 'AFTER_REPAIR';

export interface TicketImage {
  id: string;
  url: string;
  thumbnailUrl?: string;
  stage: TicketImageStage;
  caption?: string;
  uploadedAt: string;
  uploadedBy?: 'CUSTOMER' | 'TECHNICIAN';
}

export interface TicketResolution {
  resolvedAt: string;
  technicianNotes: string;
  partsReplaced?: string[];
  rootCause?: string;
}

export interface TicketStatusUpdate {
  id: string;
  title: string;
  message: string;
  timestamp: string;
}

export interface TicketFeedback {
  id: string;
  ticketId: string;
  customerId: string;
  rating: number; // 1 - 5 stars
  categories?: string[];
  comment?: string;
  createdAt: string;
  technicianPunctuality?: number;
  workQuality?: number;
}

export interface RepairEvidence {
  diagnosisNotes?: string;
  repairNotes?: string;
  partsReplaced?: string;
  additionalObservations?: string;
  beforeImages?: string[];
  afterImages?: string[];
  completionDate?: string;
  reviewNotes?: string;
  assignedDate?: string;
  submittedAt?: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  issue?: string;
  category?: TicketCategory;
  mobileCategory?: MobileTicketCategory;
  customerId?: string;
  installationId?: string;
  installationName?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerCity?: string;
  address: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTechnician?: string;
  assignedTechnicianId?: string;
  assignedDate?: string;
  inProgressAt?: string;
  submittedForReviewAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  systemCapacityKw?: number;
  description?: string;
  repairEvidence?: RepairEvidence;
  images?: TicketImage[];
  updates?: TicketStatusUpdate[];
  resolution?: TicketResolution | null;
  feedback?: TicketFeedback | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Customers & Solar Installations (adapted from SNP_solar)
// ============================================================

export type InstallationStatus =
  | 'ACTIVE'
  | 'UNDER_MAINTENANCE'
  | 'INACTIVE'
  | 'PENDING_INSPECTION';

export interface SolarPanelInfo {
  model: string;
  count: number;
  totalCapacityKw: number;
}

export interface InverterInfo {
  model: string;
  serialNumber: string;
  capacityKw: number;
  status: 'ONLINE' | 'OFFLINE' | 'WARNING';
}

export interface CustomerAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface SolarInstallation {
  id: string;
  customerId: string;
  systemName: string;
  capacityKw: number;
  installationDate: string;
  status: InstallationStatus;
  address: CustomerAddress;
  panels: SolarPanelInfo;
  inverter: InverterInfo;
  warrantyExpiryDate: string;
}

export interface DemoLoginDetails {
  username: string;
  password: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  address: CustomerAddress;
  avatarUrl?: string;
  installations?: SolarInstallation[];
  demoLogin?: DemoLoginDetails;
  createdAt: string;
}

export interface AdminCustomer extends Customer {
  totalTickets: number;
  openTicketsCount: number;
  lastServiceDate?: string;
  systemStatus?: InstallationStatus;
  totalCapacityKw?: number;
  primaryInstallation?: SolarInstallation;
}

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'follow_up'
  | 'qualified'
  | 'site_visit_scheduled'
  | 'quotation_sent'
  | 'negotiation'
  | 'won'
  | 'lost'
  | 'rejected'
  | 'site_visit'
  | 'survey_scheduled'
  | 'proposal_sent';

/** Mobile-compatible lead status enum. */
export type MobileLeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'FOLLOW_UP'
  | 'QUALIFIED'
  | 'SITE_SURVEY'
  | 'QUOTED'
  | 'CONVERTED'
  | 'LOST'
  | 'REJECTED';

export type MobileLeadSource = 'REFERRAL' | 'FIELD_VISIT' | 'WEBSITE_INQUIRY' | 'CAMPAIGN';

export interface LeadActivity {
  id: string;
  type: 'status_change' | 'note' | 'contact' | 'quotation' | 'site_visit';
  title: string;
  description: string;
  timestamp: string;
  performedBy?: string;
}

export interface LeadAdminFeedback {
  id: string;
  message: string;
  createdAt: string;
  adminName: string;
  isRead: boolean;
  salespersonReply?: string;
  repliedAt?: string;
}

export interface Lead {
  id: string;
  leadNumber: string;
  customerName: string;
  contactNumber: string;
  email?: string;
  city?: string;
  location: string;
  propertyType: 'residential' | 'commercial' | 'industrial' | 'agricultural' | 'other' | string;
  systemType?: 'residential' | 'commercial' | 'industrial' | 'agricultural' | 'other' | string;
  inquiryType?: string;
  estimatedCapacityKw: number;
  estimatedValueInr?: number;
  requirements?: string;
  leadSource?: string;
  salespersonId?: string;
  assignedSalesperson: string;
  createdAt: string;
  updatedAt?: string;
  nextFollowUpDate?: string;
  lastFollowUpAt?: string;
  status: LeadStatus;
  lostReason?: string;
  notes?: string;
  additionalRemarks?: string;
  adminFeedback?: LeadAdminFeedback[];
  activities?: LeadActivity[];
}

export type TechnicianAvailability = 'available' | 'on_site' | 'busy' | 'unavailable';
export type MobileTechnicianAvailability = 'AVAILABLE' | 'ON_SITE' | 'BUSY' | 'OFF_DUTY';
export type SalespersonAccountStatus = 'active' | 'on_leave' | 'inactive';
export type EmployeeRole = 'technician' | 'salesperson';
export type EmployeeStatus = 'active' | 'inactive';

export interface TechnicianSummary {
  id: string;
  employeeId?: string;
  name: string;
  phone: string;
  email?: string;
  avatarUrl?: string;
  specialization?: string;
  activeTicketsCount: number;
  completedTicketsCount: number;
  maxCapacity?: number;
  rating?: number;
  avgResolutionHours?: number;
  status: TechnicianAvailability;
  employmentStatus?: EmployeeStatus;
  zone: string;
  skills?: TicketCategory[];
  joinedAt?: string;
  demoLogin?: DemoLoginDetails;
}

export interface SalespersonSummary {
  id: string;
  employeeId: string;
  name: string;
  phone: string;
  email: string;
  salesRegion: string;
  status: EmployeeStatus;
  accountStatus?: SalespersonAccountStatus;
  activeLeadsCount?: number;
  wonLeadsCount?: number;
  totalLeadsCount?: number;
  monthlyRevenueInr?: number;
  monthlyTargetInr?: number;
  joinedDate?: string;
  demoLogin?: DemoLoginDetails;
}

export interface TeamMember {
  id: string;
  employeeId: string;
  name: string;
  role: EmployeeRole;
  phone: string;
  email: string;
  location: string;
  status: EmployeeStatus;
  accountStatus?: SalespersonAccountStatus;
  skills?: TicketCategory[];
  specialization?: string;
  availability?: TechnicianAvailability;
  maxCapacity?: number;
  rating?: number;
  avgResolutionHours?: number;
  activeTicketsCount?: number;
  completedTicketsCount?: number;
  activeLeadsCount?: number;
  wonLeadsCount?: number;
  totalLeadsCount?: number;
  monthlyRevenueInr?: number;
  monthlyTargetInr?: number;
  joinedDate?: string;
  demoLogin?: DemoLoginDetails;
}


export type ReportStatus =
  | 'submitted'
  | 'approved'
  | 'changes_requested'
  | 'draft'
  | 'under_review'
  | 'rejected';

/** Technician's work-outcome status (distinct from Admin review status). */
export type DailyWorkReportStatus = 'COMPLETED' | 'IN_PROGRESS' | 'FOLLOW_UP_REQUIRED';

export interface DailyReportAttachment {
  id: string;
  uri: string;
  name?: string;
  mimeType?: string;
  sizeBytes?: number;
  caption?: string;
  addedAt: string;
}

export interface ReportReviewDetails {
  reviewedBy: string;
  reviewedAt: string;
  decision: 'approved' | 'changes_requested';
  feedback?: string;
}

export interface CustomerInteractionEntry {
  id: string;
  leadId?: string;
  customerName: string;
  interactionType:
    | 'Phone Call'
    | 'Customer Meeting'
    | 'Site Visit'
    | 'Follow-up'
    | 'Quotation'
    | 'Other'
    | string;
  outcome: string;
  nextAction: string;
  nextFollowUpDate?: string;
}

export interface ReportItem {
  id: string;
  reportCode: string;
  title: string;
  type: 'site_audit' | 'commissioning' | 'maintenance' | 'sales_summary' | 'daily_log';
  employeeId: string;
  employeeName: string;
  employeeRole: 'technician' | 'salesperson';
  submittedBy: string;
  date: string;
  submissionTime: string;
  workingHours?: string;
  hoursSpent?: number;
  totalJobsCompleted?: number;
  location?: string;
  activitiesSummary: string;
  activities: string[];
  relatedTicketIds?: string[];
  relatedTicketNumbers?: string[];
  relatedLeadIds?: string[];
  pendingTasks?: string[];
  pendingWork?: string;
  blockers?: string;
  problemsEncountered?: string;
  notes?: string;
  attachedImages?: string[];
  attachments?: DailyReportAttachment[];
  workOutcomeStatus?: DailyWorkReportStatus;
  status: ReportStatus;
  reviewDetails?: ReportReviewDetails;
  // Sales specific reporting fields
  newLeadsAdded?: number;
  leadsContacted?: number;
  followUpsCompleted?: number;
  customerMeetings?: number;
  siteVisitsCompleted?: number;
  quotationsShared?: number;
  conversionsCount?: number;
  customerInteractions?: CustomerInteractionEntry[];
  challenges?: string;
  adminSupportRequired?: string;
  nextDayPlan?: string;
  updatedAt?: string;
}

// ============================================================
// Dashboard Summary & Analytics Contracts (from SNP_solar)
// ============================================================

export interface AdminActivityItem {
  id: string;
  type: 'TICKET' | 'TECHNICIAN' | 'LEAD';
  title: string;
  subtitle: string;
  timestamp: string;
  targetRoute: string;
}

export interface DailyOperationalSummary {
  dateLabel: string;
  raisedToday: number;
  resolvedToday: number;
  activeSiteVisits: number;
  newLeadsToday: number;
  avgResolutionHours: number;
  slaCompliancePct: number;
}

export interface AdminDashboardSummary {
  totalTickets: number;
  openPendingTickets: number;
  raisedTicketsCount: number;
  assignedTicketsCount: number;
  inProgressTickets: number;
  resolvedTickets: number;
  totalTechnicians: number;
  availableTechnicians: number;
  onSiteTechnicians: number;
  busyOrOffDutyTechnicians: number;
  totalCustomers: number;
  newLeadsCount: number;
  activePipelineLeads: number;
  dailySummary: DailyOperationalSummary;
  recentActivity: AdminActivityItem[];
}

export type ReportPeriod = 'TODAY' | '7D' | '30D';

export interface DailyServiceReportRow {
  dateLabel: string;
  raised: number;
  resolved: number;
  siteVisits: number;
}

export interface TicketStatusMetric {
  status: TicketStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface TicketCategoryMetric {
  category: TicketCategory;
  label: string;
  count: number;
}

export interface TechnicianPerformanceMetric {
  id: string;
  name: string;
  zone: string;
  completed: number;
  active: number;
  rating: number;
  avgHours: number;
}

export interface LeadStatusMetric {
  status: LeadStatus;
  label: string;
  count: number;
}

export interface AdminReportsData {
  period: ReportPeriod;
  periodLabel: string;
  dailyServiceReports: DailyServiceReportRow[];
  ticketStatusBreakdown: TicketStatusMetric[];
  ticketCategoryBreakdown: TicketCategoryMetric[];
  technicianPerformance: TechnicianPerformanceMetric[];
  salesSummary: {
    totalLeads: number;
    convertedLeads: number;
    conversionRatePct: number;
    pipelineValueInr: number;
    convertedValueInr: number;
    byStatus: LeadStatusMetric[];
  };
  operationalStats: {
    totalTicketsHandled: number;
    resolvedTickets: number;
    avgResolutionHours: number;
    firstVisitFixRatePct: number;
    customerSatisfactionAvg: number;
    slaCompliancePct: number;
  };
}

export type MessageType = 'direct' | 'announcement';
export type MessageFolder = 'inbox' | 'sent' | 'announcements';

export interface AppMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientType: 'individual' | 'team';
  recipientId?: string;
  recipientName: string;
  recipientRole?: UserRole;
  subject: string;
  body: string;
  preview: string;
  timestamp: string;
  type: MessageType;
  unread: boolean;
  folder: MessageFolder;
  threadId?: string;
  replyToId?: string;
}

export type MessageThread = AppMessage;

export type AdminNotificationType =
  | 'ticket_raised'
  | 'ticket_assigned'
  | 'ticket_review'
  | 'lead_new'
  | 'lead_feedback'
  | 'report_submitted';

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  type: AdminNotificationType;
  timestamp: string;
  unread: boolean;
  targetRoute: string;
  entityLabel?: string;
}

export interface NavigationItem {
  name: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string | number;
}

export interface TableColumn<T> {
  key: string;
  header: string;
  render?: (item: T) => ReactNode;
  className?: string;
}
