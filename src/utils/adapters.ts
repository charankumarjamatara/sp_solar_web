import type {
  TicketStatus,
  MobileTicketStatus,
  TicketPriority,
  MobileTicketPriority,
  TicketCategory,
  MobileTicketCategory,
  LeadStatus,
  MobileLeadStatus,
  TechnicianAvailability,
  MobileTechnicianAvailability,
  CustomerAddress,
} from '../types';

/**
 * Compatibility adapters between website lowercase enums and
 * SP Solar mobile application (SNP_solar) UPPER_SNAKE_CASE enums.
 */

const TICKET_STATUS_TO_MOBILE: Record<TicketStatus, MobileTicketStatus> = {
  open: 'RAISED',
  pending_approval: 'RAISED',
  assigned: 'ASSIGNED',
  in_progress: 'IN_PROGRESS',
  awaiting_review: 'AWAITING_ADMIN_REVIEW',
  resolved: 'RESOLVED',
  closed: 'CLOSED',
  cancelled: 'CLOSED',
};

const MOBILE_TO_TICKET_STATUS: Record<MobileTicketStatus, TicketStatus> = {
  RAISED: 'open',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  AWAITING_ADMIN_REVIEW: 'awaiting_review',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

export function toMobileTicketStatus(status: TicketStatus): MobileTicketStatus {
  return TICKET_STATUS_TO_MOBILE[status] ?? 'RAISED';
}

export function fromMobileTicketStatus(status: MobileTicketStatus): TicketStatus {
  return MOBILE_TO_TICKET_STATUS[status] ?? 'open';
}

export function toMobileTicketPriority(priority: TicketPriority): MobileTicketPriority {
  return priority.toUpperCase() as MobileTicketPriority;
}

export function fromMobileTicketPriority(priority: MobileTicketPriority): TicketPriority {
  return priority.toLowerCase() as TicketPriority;
}

export function toMobileTicketCategory(category?: TicketCategory): MobileTicketCategory {
  switch (category) {
    case 'Inverter':
      return 'INVERTER_FAULT';
    case 'Solar Panel':
      return 'PANEL_DAMAGE';
    case 'Battery':
      return 'WIRING_ELECTRICAL';
    case 'Monitoring System':
      return 'ROUTINE_MAINTENANCE';
    default:
      return 'OTHER';
  }
}

export function toMobileLeadStatus(status: LeadStatus): MobileLeadStatus {
  switch (status) {
    case 'new':
      return 'NEW';
    case 'contacted':
      return 'CONTACTED';
    case 'follow_up':
      return 'FOLLOW_UP';
    case 'qualified':
      return 'QUALIFIED';
    case 'site_visit_scheduled':
    case 'site_visit':
    case 'survey_scheduled':
      return 'SITE_SURVEY';
    case 'quotation_sent':
    case 'proposal_sent':
    case 'negotiation':
      return 'QUOTED';
    case 'won':
      return 'CONVERTED';
    case 'lost':
      return 'LOST';
    case 'rejected':
      return 'REJECTED';
    default:
      return 'NEW';
  }
}

export function fromMobileLeadStatus(status: MobileLeadStatus): LeadStatus {
  switch (status) {
    case 'NEW':
      return 'new';
    case 'CONTACTED':
      return 'contacted';
    case 'FOLLOW_UP':
      return 'follow_up';
    case 'QUALIFIED':
      return 'qualified';
    case 'SITE_SURVEY':
      return 'site_visit_scheduled';
    case 'QUOTED':
      return 'quotation_sent';
    case 'CONVERTED':
      return 'won';
    case 'LOST':
      return 'lost';
    case 'REJECTED':
      return 'rejected';
    default:
      return 'new';
  }
}

export function toMobileAvailability(
  availability: TechnicianAvailability
): MobileTechnicianAvailability {
  switch (availability) {
    case 'available':
      return 'AVAILABLE';
    case 'on_site':
      return 'ON_SITE';
    case 'busy':
      return 'BUSY';
    case 'unavailable':
      return 'OFF_DUTY';
    default:
      return 'AVAILABLE';
  }
}

export function fromMobileAvailability(
  availability: MobileTechnicianAvailability
): TechnicianAvailability {
  switch (availability) {
    case 'AVAILABLE':
      return 'available';
    case 'ON_SITE':
      return 'on_site';
    case 'BUSY':
      return 'busy';
    case 'OFF_DUTY':
      return 'unavailable';
    default:
      return 'available';
  }
}

export function formatCustomerAddress(address?: CustomerAddress): string {
  if (!address) return '';
  return [address.street, address.city, address.state, address.postalCode]
    .filter(Boolean)
    .join(', ');
}
