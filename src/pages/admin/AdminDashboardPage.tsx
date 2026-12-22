import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { KpiCard } from '../../components/ui/KpiCard';
import { useTickets } from '../../context/useTickets';
import { useCustomers } from '../../context/useCustomers';
import { useTeam } from '../../context/useTeam';
import { useLeads } from '../../context/useLeads';
import { useReports } from '../../context/useReports';
import { useNotifications } from '../../context/useNotifications';
import type { TicketStatus, LeadStatus, DailyWorkReportStatus } from '../../types';
import { formatDate, formatCurrency, formatDateTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

function renderTicketStatusBadge(status: TicketStatus) {
  switch (status) {
    case 'open':
    case 'pending_approval':
      return <Badge variant="danger" size="sm">Raised</Badge>;
    case 'assigned':
      return <Badge variant="info" size="sm">Assigned</Badge>;
    case 'in_progress':
      return <Badge variant="gold" size="sm">In Progress</Badge>;
    case 'awaiting_review':
      return <Badge variant="warning" size="sm">Waiting for Review</Badge>;
    case 'resolved':
      return <Badge variant="success" size="sm">Resolved</Badge>;
    case 'closed':
      return <Badge variant="neutral" size="sm">Closed</Badge>;
    default:
      return <Badge variant="neutral" size="sm">{String(status).replace(/_/g, ' ')}</Badge>;
  }
}

function renderLeadStatusBadge(status: LeadStatus) {
  switch (status) {
    case 'new':
      return <Badge variant="neutral" size="sm">New</Badge>;
    case 'contacted':
      return <Badge variant="info" size="sm">Contacted</Badge>;
    case 'follow_up':
      return <Badge variant="info" size="sm">Follow Up</Badge>;
    case 'qualified':
      return <Badge variant="gold" size="sm">Qualified</Badge>;
    case 'site_visit_scheduled':
    case 'site_visit':
    case 'survey_scheduled':
      return <Badge variant="gold" size="sm">Site Visit</Badge>;
    case 'quotation_sent':
    case 'proposal_sent':
      return <Badge variant="gold" size="sm">Quotation Sent</Badge>;
    case 'negotiation':
      return <Badge variant="warning" size="sm">Negotiation</Badge>;
    case 'won':
      return <Badge variant="success" size="sm">Won</Badge>;
    case 'lost':
      return <Badge variant="danger" size="sm">Lost</Badge>;
    case 'rejected':
      return <Badge variant="danger" size="sm">Rejected</Badge>;
    default:
      return <Badge variant="neutral" size="sm">{String(status).replace(/_/g, ' ')}</Badge>;
  }
}

function renderWorkOutcomeBadge(outcome?: DailyWorkReportStatus) {
  switch (outcome) {
    case 'COMPLETED':
      return <Badge variant="success" size="sm">Completed</Badge>;
    case 'IN_PROGRESS':
      return <Badge variant="info" size="sm">In Progress</Badge>;
    case 'FOLLOW_UP_REQUIRED':
      return <Badge variant="gold" size="sm">Follow-up</Badge>;
    default:
      return null;
  }
}

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { tickets } = useTickets();
  const { customers, installations } = useCustomers();
  const { teamMembers } = useTeam();
  const { leads } = useLeads();
  const { reports } = useReports();
  const { notifications, unreadCount, markAsRead } = useNotifications();

  // A. Operational Ticket Summary (6-status lifecycle; closed excluded from active)
  const ticketCounts = useMemo(() => {
    const raised = tickets.filter(
      (t) => t.status === 'open' || t.status === 'pending_approval'
    ).length;
    const assigned = tickets.filter((t) => t.status === 'assigned').length;
    const inProgress = tickets.filter((t) => t.status === 'in_progress').length;
    const awaitingReview = tickets.filter((t) => t.status === 'awaiting_review').length;
    const resolved = tickets.filter((t) => t.status === 'resolved').length;
    const closed = tickets.filter((t) => t.status === 'closed').length;
    const active = raised + assigned + inProgress + awaitingReview;
    return {
      total: tickets.length,
      raised,
      assigned,
      inProgress,
      awaitingReview,
      resolved,
      closed,
      active,
    };
  }, [tickets]);

  // B. Recent Tickets (sorted newest first)
  const recentTickets = useMemo(
    () =>
      [...tickets]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [tickets]
  );

  // C. Customers & Installations
  const customerOverview = useMemo(() => {
    const activeInstallations = installations.filter((i) => i.status === 'ACTIVE').length;
    const attentionInstallations = installations.filter(
      (i) => i.status === 'UNDER_MAINTENANCE' || i.status === 'PENDING_INSPECTION'
    ).length;
    return {
      totalCustomers: customers.length,
      totalInstallations: installations.length,
      activeInstallations,
      attentionInstallations,
    };
  }, [customers, installations]);

  // D. Technician Overview (using TeamProvider actual availability, never inferred from tickets)
  const technicianOverview = useMemo(() => {
    const techMembers = teamMembers.filter((m) => m.role === 'technician');
    const available = techMembers.filter((t) => t.availability === 'available').length;
    const onSite = techMembers.filter((t) => t.availability === 'on_site').length;
    const busy = techMembers.filter((t) => t.availability === 'busy').length;
    const offDuty = techMembers.filter((t) => t.availability === 'unavailable').length;
    const activeWorkload = techMembers.reduce((sum, t) => sum + (t.activeTicketsCount ?? 0), 0);
    const totalCapacity = techMembers.reduce((sum, t) => sum + (t.maxCapacity ?? 0), 0);
    return {
      total: techMembers.length,
      available,
      onSite,
      busy,
      offDuty,
      activeWorkload,
      totalCapacity,
    };
  }, [teamMembers]);

  // E. Leads Overview & Recent Leads
  const leadOverview = useMemo(() => {
    const followUp = leads.filter((l) => l.status === 'follow_up').length;
    const qualified = leads.filter((l) => l.status === 'qualified').length;
    const rejected = leads.filter((l) => l.status === 'rejected').length;
    const pipelineValueInr = leads
      .filter((l) => l.status !== 'lost' && l.status !== 'rejected' && l.status !== 'won')
      .reduce(
        (sum, l) => sum + (l.estimatedValueInr && l.estimatedValueInr > 0 ? l.estimatedValueInr : 0),
        0
      );
    return {
      total: leads.length,
      followUp,
      qualified,
      rejected,
      pipelineValueInr,
    };
  }, [leads]);

  const recentLeads = useMemo(
    () =>
      [...leads]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [leads]
  );

  // F. Pending Daily Report Reviews
  const pendingReports = useMemo(
    () =>
      reports
        .filter((r) => r.status === 'submitted')
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [reports]
  );

  // G. Recent Notifications (from NotificationProvider)
  const recentNotifications = useMemo(() => notifications.slice(0, 4), [notifications]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of tickets, customers, technicians, and leads"
      />

      {/* A. Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Tickets"
          value={ticketCounts.total}
          subtitle={`${ticketCounts.active} active · ${ticketCounts.closed} closed`}
          accentColor="navy"
        />
        <KpiCard
          title="Waiting for Review"
          value={ticketCounts.awaitingReview}
          subtitle={`${ticketCounts.raised} raised · ${ticketCounts.inProgress} in progress`}
          accentColor="warning"
        />
        <KpiCard
          title="Resolved & Closed"
          value={ticketCounts.resolved + ticketCounts.closed}
          subtitle={`${ticketCounts.resolved} resolved · ${ticketCounts.closed} closed`}
          accentColor="success"
        />
        <KpiCard
          title="Total Leads"
          value={leadOverview.total}
          subtitle={`Estimated value: ${formatCurrency(leadOverview.pipelineValueInr)}`}
          accentColor="gold"
        />
      </div>

      {/* Six-Status Ticket Lifecycle Strip */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#001735]">
            Ticket Status Summary
          </span>
          <Link
            to="/admin/tickets"
            className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors"
          >
            View All
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
          {[
            { label: 'Raised', value: ticketCounts.raised, bg: 'bg-[#FEF3F2] border-[#FECACA]', text: 'text-[#B91C1C]' },
            { label: 'Assigned', value: ticketCounts.assigned, bg: 'bg-[#EFF8FF] border-[#BAE6FD]', text: 'text-[#0369A1]' },
            { label: 'In Progress', value: ticketCounts.inProgress, bg: 'bg-[#FFF8EB] border-[#F2C66D]/70', text: 'text-[#9A6B16]' },
            { label: 'Waiting for Review', value: ticketCounts.awaitingReview, bg: 'bg-[#FFFAEB] border-[#FEDF89]', text: 'text-[#B54708]' },
            { label: 'Resolved', value: ticketCounts.resolved, bg: 'bg-[#ECFDF3] border-[#ABEFC6]', text: 'text-[#027A48]' },
            { label: 'Closed', value: ticketCounts.closed, bg: 'bg-[#F5F6F8] border-[#EAECF0]', text: 'text-[#475467]' },
          ].map((item) => (
            <div key={item.label} className={cn('p-2.5 rounded-xl border', item.bg)}>
              <div className={cn('text-lg font-bold', item.text)}>{item.value}</div>
              <div className="text-[11px] text-[#667085] mt-0.5">{item.label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* B. Recent Tickets & E. Leads Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Recent Tickets */}
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Recent Tickets</CardTitle>
            <Link
              to="/admin/tickets"
              className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors shrink-0"
            >
              View All
            </Link>
          </CardHeader>

          <CardContent className="p-0">
            {recentTickets.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#667085]">
                No service tickets recorded yet.
              </div>
            ) : (
              <>
                {/* Mobile stacked card list */}
                <div className="md:hidden divide-y divide-[#F0F2F5]">
                  {recentTickets.map((ticket) => (
                    <button
                      key={ticket.id}
                      type="button"
                      onClick={() =>
                        navigate(`/admin/tickets?ticket=${encodeURIComponent(ticket.ticketNumber)}`)
                      }
                      className="w-full p-4 text-left space-y-1.5 hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#001735]">
                          {ticket.ticketNumber}
                        </span>
                        {renderTicketStatusBadge(ticket.status)}
                      </div>
                      <div className="text-sm font-semibold text-[#001735] truncate">
                        {ticket.customerName}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#667085]">
                        <span className="truncate">
                          {ticket.issue || ticket.category || ticket.title}
                        </span>
                        <span className="shrink-0 text-[11px]">
                          {formatDate(ticket.createdAt)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Desktop table (unchanged) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-[#F8F9FB] border-b border-[#EAECF0] text-xs font-semibold text-[#667085]">
                        <th className="py-3 px-4 whitespace-nowrap">Ticket</th>
                        <th className="py-3 px-3">Customer</th>
                        <th className="py-3 px-3">Issue / Category</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-4 hidden sm:table-cell whitespace-nowrap">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F2F5]">
                      {recentTickets.map((ticket) => (
                        <tr
                          key={ticket.id}
                          onClick={() =>
                            navigate(`/admin/tickets?ticket=${encodeURIComponent(ticket.ticketNumber)}`)
                          }
                          className="hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer group"
                        >
                          <td className="py-3 px-4 font-semibold text-[#001735] group-hover:text-[#C48E28] transition-colors whitespace-nowrap">
                            {ticket.ticketNumber}
                          </td>
                          <td className="py-3 px-3 font-medium text-[#001735] whitespace-nowrap">
                            {ticket.customerName}
                          </td>
                          <td className="py-3 px-3 text-[#667085] max-w-[180px] truncate">
                            {ticket.issue || ticket.category || ticket.title}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {renderTicketStatusBadge(ticket.status)}
                          </td>
                          <td className="py-3 px-4 text-[#667085] text-xs hidden sm:table-cell whitespace-nowrap">
                            {formatDate(ticket.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Leads Overview & Recent Leads */}
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Leads</CardTitle>
            <Link
              to="/admin/leads"
              className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors shrink-0"
            >
              View All
            </Link>
          </CardHeader>

          <CardContent className="p-0">
            <div className="px-4 py-3 border-b border-[#F0F2F5] grid grid-cols-3 gap-2 text-center bg-[#F8F9FB]">
              <div className="p-2 rounded-lg bg-white border border-[#EAECF0]">
                <div className="text-sm font-bold text-[#0369A1]">{leadOverview.followUp}</div>
                <div className="text-[10px] text-[#667085]">Follow Up</div>
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#EAECF0]">
                <div className="text-sm font-bold text-[#9A6B16]">{leadOverview.qualified}</div>
                <div className="text-[10px] text-[#667085]">Qualified</div>
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#EAECF0]">
                <div className="text-sm font-bold text-[#B91C1C]">{leadOverview.rejected}</div>
                <div className="text-[10px] text-[#667085]">Rejected</div>
              </div>
            </div>

            {recentLeads.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#667085]">
                No leads recorded yet.
              </div>
            ) : (
              <>
                {/* Mobile stacked card list */}
                <div className="md:hidden divide-y divide-[#F0F2F5]">
                  {recentLeads.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() =>
                        navigate(`/admin/leads?lead=${encodeURIComponent(lead.leadNumber)}`)
                      }
                      className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#001735] truncate">
                          {lead.customerName}
                        </div>
                        <div className="text-xs text-[#667085] truncate mt-0.5">
                          {lead.location}
                        </div>
                      </div>
                      <div className="shrink-0">{renderLeadStatusBadge(lead.status)}</div>
                    </button>
                  ))}
                </div>

                {/* Desktop table (unchanged) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-[#F8F9FB] border-b border-[#EAECF0] text-xs font-semibold text-[#667085]">
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-3">Location</th>
                        <th className="py-2.5 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F2F5]">
                      {recentLeads.map((lead) => (
                        <tr
                          key={lead.id}
                          onClick={() =>
                            navigate(`/admin/leads?lead=${encodeURIComponent(lead.leadNumber)}`)
                          }
                          className="hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer group"
                        >
                          <td className="py-3 px-4 font-medium text-[#001735] group-hover:text-[#C48E28] transition-colors max-w-[150px] truncate">
                            {lead.customerName}
                          </td>
                          <td className="py-3 px-3 text-[#667085] max-w-[140px] truncate">
                            {lead.location}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {renderLeadStatusBadge(lead.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* C. Customers & Installations + D. Technician Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Customers & Installations */}
        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#001735]">Customers</h3>
            <Link
              to="/admin/customers"
              className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#EAECF0]">
              <div className="text-lg font-bold text-[#001735]">{customerOverview.totalCustomers}</div>
              <div className="text-[11px] text-[#667085]">Customers</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#EAECF0]">
              <div className="text-lg font-bold text-[#001735]">{customerOverview.totalInstallations}</div>
              <div className="text-[11px] text-[#667085]">Installations</div>
            </div>
            <div className="p-3 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6]">
              <div className="text-lg font-bold text-[#027A48]">{customerOverview.activeInstallations}</div>
              <div className="text-[11px] text-[#027A48]">Active</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FFF8EB] border border-[#F2C66D]/70">
              <div className="text-lg font-bold text-[#9A6B16]">{customerOverview.attentionInstallations}</div>
              <div className="text-[11px] text-[#9A6B16]">Needs Attention</div>
            </div>
          </div>
        </Card>

        {/* Technician Overview */}
        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#001735]">Technician Status</h3>
            <Link
              to="/admin/technicians"
              className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6]">
              <div className="text-lg font-bold text-[#027A48]">{technicianOverview.available}</div>
              <div className="text-[11px] text-[#027A48]">Available</div>
            </div>
            <div className="p-3 rounded-xl bg-[#EFF8FF] border border-[#BAE6FD]">
              <div className="text-lg font-bold text-[#0369A1]">{technicianOverview.onSite}</div>
              <div className="text-[11px] text-[#0369A1]">On Site</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FFF8EB] border border-[#F2C66D]/70">
              <div className="text-lg font-bold text-[#9A6B16]">{technicianOverview.busy}</div>
              <div className="text-[11px] text-[#9A6B16]">Busy</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F2F4F7] border border-[#EAECF0]">
              <div className="text-lg font-bold text-[#475467]">{technicianOverview.offDuty}</div>
              <div className="text-[11px] text-[#475467]">Off Duty</div>
            </div>
          </div>
          <div className="text-xs text-[#667085] flex items-center justify-between pt-1">
            <span>Active Workload vs. Capacity</span>
            <strong className="text-[#001735]">
              {technicianOverview.activeWorkload} / {technicianOverview.totalCapacity || '—'} jobs
            </strong>
          </div>
        </Card>
      </div>

      {/* F. Pending Daily Report Reviews + G. Recent Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Pending Daily Report Reviews */}
        <Card>
          <CardHeader>
            <CardTitle>Pending Daily Reports ({pendingReports.length})</CardTitle>
            <Link
              to="/admin/reports?tab=daily_reports"
              className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors shrink-0"
            >
              View All
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {pendingReports.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#667085]">
                No daily reports awaiting Admin review.
              </div>
            ) : (
              <div className="divide-y divide-[#F0F2F5]">
                {pendingReports.slice(0, 4).map((report) => (
                  <Link
                    key={report.id}
                    to="/admin/reports?tab=daily_reports"
                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#F5F6F8]/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#001735]">
                          {report.reportCode}
                        </span>
                        <span className="text-xs text-[#475467] truncate">
                          {report.employeeName}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#667085] truncate mt-0.5">
                        {report.activitiesSummary}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {renderWorkOutcomeBadge(report.workOutcomeStatus)}
                      <span className="text-[11px] text-[#667085] whitespace-nowrap">
                        {formatDate(report.date)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Notifications */}
        <Card>
          <CardHeader>
            <CardTitle>
              Recent Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ''}
            </CardTitle>
            <Link
              to="/admin/notifications"
              className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors shrink-0"
            >
              View All
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentNotifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#667085]">
                No operational notifications at the moment.
              </div>
            ) : (
              <div className="divide-y divide-[#F0F2F5]">
                {recentNotifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markAsRead(item.id);
                      navigate(item.targetRoute);
                    }}
                    className={cn(
                      'w-full p-3.5 text-left flex items-start justify-between gap-3 hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer',
                      item.unread && 'bg-[#FFFDF7]'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {item.unread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DDA746] shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-[#001735] truncate">
                          {item.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#667085] truncate mt-0.5">
                        {item.description}
                      </p>
                    </div>
                    <span className="text-[10px] text-[#667085] shrink-0 whitespace-nowrap">
                      {formatDateTime(item.timestamp)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
