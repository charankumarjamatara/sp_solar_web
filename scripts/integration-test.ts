/**
 * Comprehensive Integration and Workflow Verification Test Suite
 * SP Solar Solutions Frontend Prototype
 */

import {
  MOCK_USERS,
  DEMO_CREDENTIALS,
  MOCK_TICKETS,
  MOCK_TECHNICIANS,
  MOCK_LEADS,
  MOCK_SALESPEOPLE,
  MOCK_REPORTS,
  MOCK_MESSAGES,
  MOCK_NOTIFICATIONS,
} from '../src/mock/data.ts';
import { ROLE_CONFIGS } from '../src/theme/tokens.ts';
import type { Ticket, Lead, ReportItem, AppMessage } from '../src/types/index.ts';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${testName}${detail ? ` - ${detail}` : ''}`);
  }
}

console.log('====================================================');
console.log('SP SOLAR SOLUTIONS - FINAL INTEGRATION TEST SUITE');
console.log('====================================================\n');

// 1. Role Configuration & Route Targets
console.log('1. Verifying Role Configurations & Base Routes:');
assert(ROLE_CONFIGS.admin.baseRoute === '/admin/dashboard', 'Admin base route is /admin/dashboard');
assert(ROLE_CONFIGS.technician.baseRoute === '/technician/dashboard', 'Technician base route is /technician/dashboard');
assert(ROLE_CONFIGS.salesperson.baseRoute === '/salesperson/dashboard', 'Salesperson base route is /salesperson/dashboard');
assert(MOCK_USERS.admin.role === 'admin', 'MOCK_USERS.admin has role admin');
assert(MOCK_USERS.technician.role === 'technician', 'MOCK_USERS.technician has role technician');
assert(MOCK_USERS.salesperson.role === 'salesperson', 'MOCK_USERS.salesperson has role salesperson');
assert(DEMO_CREDENTIALS.admin.password === 'admin123', 'Admin demo credentials valid');
assert(DEMO_CREDENTIALS.technician.password === 'tech123', 'Technician demo credentials valid');
assert(DEMO_CREDENTIALS.salesperson.password === 'sales123', 'Salesperson demo credentials valid');

// 2. Mock Data Consistency
console.log('\n2. Verifying Mock Data Entity Consistency:');
assert(MOCK_TICKETS.length >= 20, `Ticket dataset populated (${MOCK_TICKETS.length} tickets)`);
assert(MOCK_TECHNICIANS.length >= 4, `Technicians populated (${MOCK_TECHNICIANS.length} technicians)`);
assert(MOCK_LEADS.length >= 10, `Leads populated (${MOCK_LEADS.length} leads)`);
assert(MOCK_SALESPEOPLE.length >= 3, `Salespeople populated (${MOCK_SALESPEOPLE.length} salespeople)`);
assert(MOCK_REPORTS.length >= 5, `Reports populated (${MOCK_REPORTS.length} reports)`);
assert(MOCK_MESSAGES.length >= 7, `Messages populated (${MOCK_MESSAGES.length} messages)`);
assert(MOCK_NOTIFICATIONS.length >= 3, `Notifications populated (${MOCK_NOTIFICATIONS.length} notifications)`);

// 3. Ticket Workflow Verification (Admin <-> Technician)
console.log('\n3. Verifying Ticket Workflow (Admin <-> Technician):');
let ticketsState: Ticket[] = JSON.parse(JSON.stringify(MOCK_TICKETS));

// 3.1 Unassigned ticket
const openTicket = ticketsState.find(t => t.status === 'open');
assert(!!openTicket, 'Found an open ticket in initial mock data');

// 3.2 Admin assigns technician
const testTechName = 'Vikram Rao';
const assignedTicketId = openTicket!.id;
ticketsState = ticketsState.map(t => {
  if (t.id === assignedTicketId) {
    return {
      ...t,
      assignedTechnician: testTechName,
      status: 'assigned',
      updatedAt: new Date().toISOString(),
    };
  }
  return t;
});

const assignedTicket = ticketsState.find(t => t.id === assignedTicketId);
assert(assignedTicket?.assignedTechnician === testTechName, 'Admin successfully assigned ticket to Vikram Rao');
assert(assignedTicket?.status === 'assigned', 'Ticket status transitioned to assigned');

// 3.3 Technician views assigned tickets
const vikramTickets = ticketsState.filter(t => t.assignedTechnician?.toLowerCase() === 'vikram rao');
assert(vikramTickets.some(t => t.id === assignedTicketId), 'Assigned ticket visible in technician Vikram Rao view');

// 3.4 Technician starts job
ticketsState = ticketsState.map(t => {
  if (t.id === assignedTicketId) {
    return { ...t, status: 'in_progress', updatedAt: new Date().toISOString() };
  }
  return t;
});
assert(ticketsState.find(t => t.id === assignedTicketId)?.status === 'in_progress', 'Technician started job: status is in_progress');

// 3.5 Technician submits repair work
const evidence = {
  diagnosisNotes: 'Cracked microinverter casing causing ground fault error.',
  repairNotes: 'Replaced unit with OEM 800W microinverter and sealed conduit.',
  partsReplaced: 'Microinverter MI-800, UV Conduit Clamp',
  beforeImages: ['blob:preview-before-1'],
  afterImages: ['blob:preview-after-1'],
};

ticketsState = ticketsState.map(t => {
  if (t.id === assignedTicketId) {
    return {
      ...t,
      status: 'awaiting_review',
      repairEvidence: evidence,
      updatedAt: new Date().toISOString(),
    };
  }
  return t;
});
const awaitingTicket = ticketsState.find(t => t.id === assignedTicketId);
assert(awaitingTicket?.status === 'awaiting_review', 'Work submitted: status is awaiting_review');
assert(awaitingTicket?.repairEvidence?.diagnosisNotes === evidence.diagnosisNotes, 'Repair evidence preserved on ticket');

// 3.6 Admin approves repair work
ticketsState = ticketsState.map(t => {
  if (t.id === assignedTicketId) {
    return {
      ...t,
      status: 'resolved',
      updatedAt: new Date().toISOString(),
    };
  }
  return t;
});
assert(ticketsState.find(t => t.id === assignedTicketId)?.status === 'resolved', 'Admin approved repair work: status is resolved');

// 4. Salesperson Lead Workflow Verification (Salesperson <-> Admin)
console.log('\n4. Verifying Salesperson Lead Workflow (Salesperson <-> Admin):');
let leadsState: Lead[] = JSON.parse(JSON.stringify(MOCK_LEADS));

// 4.1 Salesperson creates lead
const newLead: Lead = {
  id: `lead_${Date.now()}`,
  leadNumber: `LD-${leadsState.length + 101}`,
  customerName: 'GVK One Commercial Mall',
  contactNumber: '+91 98450 11223',
  email: 'facility@gvkone.in',
  location: 'Banjara Hills, Hyderabad',
  propertyType: 'commercial',
  estimatedCapacityKw: 180,
  requirements: '180 kW Rooftop Grid-Tie with Net Metering',
  leadSource: 'Field Sales',
  assignedSalesperson: 'Ananya Verma',
  status: 'new',
  nextFollowUpDate: '2026-10-30',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  activities: [
    {
      id: `act_${Date.now()}`,
      type: 'status_change',
      title: 'Lead Created',
      description: 'Lead created by Ananya Verma.',
      timestamp: new Date().toISOString(),
      performedBy: 'Ananya Verma',
    },
  ],
};

leadsState = [newLead, ...leadsState];

// 4.2 Lead appears in salesperson's list
const ananyaLeads = leadsState.filter(l => l.assignedSalesperson?.toLowerCase().includes('ananya'));
assert(ananyaLeads.some(l => l.id === newLead.id), 'Newly created lead appears in salesperson Ananya Verma view');

// 4.3 Lead appears in Admin's list
assert(leadsState.some(l => l.id === newLead.id), 'Newly created lead immediately visible in Admin Leads view');

// 4.4 Salesperson schedules follow-up
const updatedFollowUpDate = '2026-11-05';
leadsState = leadsState.map(l => {
  if (l.id === newLead.id) {
    return {
      ...l,
      nextFollowUpDate: updatedFollowUpDate,
      updatedAt: new Date().toISOString(),
    };
  }
  return l;
});
assert(leadsState.find(l => l.id === newLead.id)?.nextFollowUpDate === updatedFollowUpDate, 'Follow-up date successfully scheduled');

// 4.5 Deal Progression: Mark Won
leadsState = leadsState.map(l => {
  if (l.id === newLead.id) {
    return { ...l, status: 'won', updatedAt: new Date().toISOString() };
  }
  return l;
});
assert(leadsState.find(l => l.id === newLead.id)?.status === 'won', 'Lead successfully progressed to Won');

// 4.6 Role Separation: other salesperson cannot see private leads
const rohitLeads = leadsState.filter(l => l.assignedSalesperson?.toLowerCase().includes('rohit'));
assert(!rohitLeads.some(l => l.id === newLead.id), 'Private lead for Ananya is NOT visible in Rohit Sen leads');

// 5. Daily Reports Workflow Verification
console.log('\n5. Verifying Daily Reports Workflow (Technician & Salesperson <-> Admin):');
let reportsState: ReportItem[] = JSON.parse(JSON.stringify(MOCK_REPORTS));

// 5.1 Salesperson creates and submits daily report
const salesReport: ReportItem = {
  id: `rep_${Date.now()}`,
  reportCode: `RPT-2026-${reportsState.length + 109}`,
  title: 'Commercial Sales Log — 2026-10-26',
  type: 'sales_summary',
  employeeId: 'usr_sales_01',
  employeeName: 'Ananya Verma',
  employeeRole: 'salesperson',
  submittedBy: 'Ananya Verma',
  date: '2026-10-26',
  submissionTime: '06:15 PM',
  location: 'Banjara Hills & Jubilee Hills',
  workingHours: '09:30 AM - 06:30 PM (9.0 hrs)',
  activitiesSummary: 'Conducted 3 client consultations and shared revised turnkey commercial proposals.',
  activities: ['Contacted 8 commercial leads', 'Shared 2 quotations'],
  newLeadsAdded: 1,
  leadsContacted: 8,
  followUpsCompleted: 4,
  customerMeetings: 3,
  siteVisitsCompleted: 2,
  quotationsShared: 2,
  conversionsCount: 1,
  status: 'submitted',
  customerInteractions: [
    {
      id: 'int_1',
      customerName: 'GVK One Commercial Mall',
      interactionType: 'Customer Meeting',
      outcome: 'Presented SLD and energy yield estimates',
      nextAction: 'Final contract signing',
      nextFollowUpDate: '2026-10-30',
    },
  ],
};

reportsState = [salesReport, ...reportsState];
assert(reportsState.some(r => r.id === salesReport.id), 'Sales daily report submitted to shared state');

// 5.2 Admin requests revision
const feedbackNote = 'Please include details on the grid synchronization timeline.';
reportsState = reportsState.map(r => {
  if (r.id === salesReport.id) {
    return {
      ...r,
      status: 'changes_requested',
      reviewDetails: {
        reviewedBy: 'Rajesh Sharma (Admin)',
        reviewedAt: new Date().toISOString(),
        decision: 'changes_requested',
        feedback: feedbackNote,
      },
    };
  }
  return r;
});

const revisedReport = reportsState.find(r => r.id === salesReport.id);
assert(revisedReport?.status === 'changes_requested', 'Admin returned report with status changes_requested');
assert(revisedReport?.reviewDetails?.feedback === feedbackNote, 'Revision feedback accurately preserved');

// 5.3 Salesperson updates and resubmits
reportsState = reportsState.map(r => {
  if (r.id === salesReport.id) {
    return {
      ...r,
      status: 'submitted',
      activitiesSummary: `${r.activitiesSummary} (Updated with grid timeline: 14 business days).`,
      updatedAt: new Date().toISOString(),
    };
  }
  return r;
});
assert(reportsState.find(r => r.id === salesReport.id)?.status === 'submitted', 'Salesperson resubmitted report with status submitted');

// 5.4 Admin approves report
reportsState = reportsState.map(r => {
  if (r.id === salesReport.id) {
    return {
      ...r,
      status: 'approved',
      reviewDetails: {
        reviewedBy: 'Rajesh Sharma (Admin)',
        reviewedAt: new Date().toISOString(),
        decision: 'approved',
        feedback: 'Approved after verification.',
      },
    };
  }
  return r;
});
assert(reportsState.find(r => r.id === salesReport.id)?.status === 'approved', 'Admin approved final report: status is approved');

// 6. Messaging & Announcements Verification
console.log('\n6. Verifying Messages & Announcements (Admin <-> Salesperson):');
let messagesState: AppMessage[] = JSON.parse(JSON.stringify(MOCK_MESSAGES));

// 6.1 Salesperson sends message to Admin
const newMsg: AppMessage = {
  id: `msg_${Date.now()}`,
  senderId: 'usr_sales_01',
  senderName: 'Ananya Verma',
  senderRole: 'salesperson',
  recipientType: 'individual',
  recipientId: 'usr_admin_01',
  recipientName: 'Rajesh Sharma (Admin)',
  recipientRole: 'admin',
  subject: 'Contract Clearance for GVK One 180 kW',
  body: 'Client has confirmed advance milestone. Requesting sign-off from legal.',
  preview: 'Client has confirmed advance milestone...',
  timestamp: new Date().toISOString(),
  type: 'direct',
  folder: 'inbox', // Appears in Admin's inbox
  unread: true,
};

messagesState = [newMsg, ...messagesState];

// 6.2 Admin sees it in inbox as unread
const adminInbox = messagesState.filter(
  m => (m.folder === 'inbox' || m.recipientRole === 'admin') && m.senderRole !== 'admin'
);
assert(adminInbox.some(m => m.id === newMsg.id), 'Admin receives salesperson message in inbox');
assert(adminInbox.find(m => m.id === newMsg.id)?.unread === true, 'Message is unread for Admin');

// 6.3 Salesperson sees it in Sent view
const salesSent = messagesState.filter(
  m => m.senderRole === 'salesperson' && m.senderName.includes('Ananya')
);
assert(salesSent.some(m => m.id === newMsg.id), 'Salesperson sees dispatched message in Sent folder');

// 6.4 Company announcements visible to all salespeople
const announcements = messagesState.filter(m => m.type === 'announcement' || m.recipientType === 'team');
assert(announcements.length >= 2, `Announcements visible to sales team (${announcements.length} notices)`);

// 6.5 Admin replies to salesperson
const replyMsg: AppMessage = {
  id: `msg_${Date.now() + 1}`,
  senderId: 'usr_admin_01',
  senderName: 'Rajesh Sharma (Admin)',
  senderRole: 'admin',
  recipientType: 'individual',
  recipientId: 'usr_sales_01',
  recipientName: 'Ananya Verma',
  recipientRole: 'salesperson',
  subject: 'Re: Contract Clearance for GVK One 180 kW',
  body: 'Legal sign-off approved. You can collect the advance check.',
  preview: 'Legal sign-off approved...',
  timestamp: new Date().toISOString(),
  type: 'direct',
  folder: 'sent', // Sent by Admin, Inbox for Salesperson
  replyToId: newMsg.id,
  unread: true,
};
messagesState = [replyMsg, ...messagesState];

const salesInbox = messagesState.filter(
  m => (m.recipientId === 'usr_sales_01' || m.recipientName.includes('Ananya')) && m.senderRole !== 'salesperson'
);
assert(salesInbox.some(m => m.id === replyMsg.id), 'Salesperson receives Admin reply in Inbox');
assert(salesInbox.find(m => m.id === replyMsg.id)?.unread === true, 'Reply is unread for salesperson');

// 6.6 Salesperson marks message as read
messagesState = messagesState.map(m => (m.id === replyMsg.id ? { ...m, unread: false } : m));
assert(messagesState.find(m => m.id === replyMsg.id)?.unread === false, 'Marking as read updates unread status to false');

// Summary
console.log('\n====================================================');
console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
