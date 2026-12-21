import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { KpiCard } from '../../components/ui/KpiCard';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  FileCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  RotateCcw,
  Wrench,
  Briefcase,
  ExternalLink,
  Eye,
  X,
  FileText,
  AlertTriangle,
  Check,
  ImageIcon,
  Ticket as TicketIcon,
  Target,
  BarChart3,
} from 'lucide-react';
import { ReportsAnalyticsSection } from '../../components/admin/ReportsAnalyticsSection';
import { useReports } from '../../context/useReports';
import { useTickets } from '../../context/useTickets';
import { useLeads } from '../../context/useLeads';
import type {
  ReportItem,
  ReportStatus,
  DailyWorkReportStatus,
  Lead,
} from '../../types';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

function formatFileSize(bytes?: number): string | null {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImageMimeOrUri(mimeType?: string, uri?: string): boolean {
  if (mimeType && mimeType.startsWith('image/')) return true;
  if (!uri) return false;
  return (
    uri.startsWith('data:image/') ||
    /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(uri)
  );
}

export const AdminReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { reports, approveReport, requestChanges } = useReports();
  const { tickets } = useTickets();
  const { leads } = useLeads();

  const [activeTab, setActiveTab] = useState<'analytics' | 'daily_reports'>(() =>
    searchParams.get('tab') === 'daily_reports' ? 'daily_reports' : 'analytics'
  );

  const handleTabChange = (tab: 'analytics' | 'daily_reports') => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'daily_reports') {
      next.set('tab', 'daily_reports');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  // Search, filter, date selection, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'technician' | 'salesperson'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc'>('date_desc');

  // Drawer & modal states
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [approveConfirmReport, setApproveConfirmReport] = useState<ReportItem | null>(null);
  const [requestChangesReport, setRequestChangesReport] = useState<ReportItem | null>(null);
  const [changeFeedbackInput, setChangeFeedbackInput] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  // Referenced inspection items
  const [inspectedLead, setInspectedLead] = useState<Lead | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [brokenImageKeys, setBrokenImageKeys] = useState<Record<string, boolean>>({});

  // Success / feedback notification banner
  const [notification, setNotification] = useState<{
    type: 'success' | 'info';
    message: string;
  } | null>(null);

  const showNotification = (type: 'success' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Distinct dates present in reports
  const availableDates = useMemo(() => {
    const set = new Set<string>();
    reports.forEach((r) => {
      if (r.date) set.add(r.date);
    });
    return Array.from(set).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  }, [reports]);

  // 1. Calculate Compact Summary Cards
  // Period scope is based on dateFilter if chosen, or full dataset
  const periodReports = useMemo(() => {
    if (dateFilter === 'all') return reports;
    return reports.filter((r) => r.date === dateFilter);
  }, [reports, dateFilter]);

  const totalReportsCount = periodReports.length;
  const pendingReviewCount = periodReports.filter((r) => r.status === 'submitted').length;
  const approvedCount = periodReports.filter((r) => r.status === 'approved').length;
  const changesRequestedCount = periodReports.filter((r) => r.status === 'changes_requested').length;

  // 2. Filter & Sort Reports for Table Display
  const filteredReports = useMemo(() => {
    return reports
      .filter((report) => {
        // Search by report ID, employee name, summary, related ticket ID, or customer name
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesCode = report.reportCode.toLowerCase().includes(q);
          const matchesName = report.employeeName.toLowerCase().includes(q);
          const matchesSummary = report.activitiesSummary.toLowerCase().includes(q);
          const matchesRelatedTicket = (report.relatedTicketIds || []).some((tid) => {
            const ticket = tickets.find((t) => t.id === tid);
            return (
              tid.toLowerCase().includes(q) ||
              (ticket?.ticketNumber || '').toLowerCase().includes(q) ||
              (ticket?.customerName || '').toLowerCase().includes(q)
            );
          });
          const matchesRelatedTicketNumbers = (report.relatedTicketNumbers || []).some((num) =>
            num.toLowerCase().includes(q)
          );
          const matchesPendingWork = (report.pendingWork || '').toLowerCase().includes(q);
          const matchesProblems = (report.problemsEncountered || '').toLowerCase().includes(q);
          const matchesRelatedLead = (report.relatedLeadIds || []).some((lid) => {
            const lead = leads.find((l) => l.id === lid);
            return (
              lid.toLowerCase().includes(q) ||
              (lead?.leadNumber || '').toLowerCase().includes(q) ||
              (lead?.customerName || '').toLowerCase().includes(q)
            );
          });
          if (
            !matchesCode &&
            !matchesName &&
            !matchesSummary &&
            !matchesRelatedTicket &&
            !matchesRelatedTicketNumbers &&
            !matchesPendingWork &&
            !matchesProblems &&
            !matchesRelatedLead
          ) {
            return false;
          }
        }

        // Role filter
        if (roleFilter !== 'all' && report.employeeRole !== roleFilter) {
          return false;
        }

        // Status filter
        if (statusFilter !== 'all' && report.status !== statusFilter) {
          return false;
        }

        // Date filter
        if (dateFilter !== 'all' && report.date !== dateFilter) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.date).getTime() - new Date(a.date).getTime();
        return sortBy === 'date_desc' ? diff : -diff;
      });
  }, [reports, tickets, leads, searchQuery, roleFilter, statusFilter, dateFilter, sortBy]);

  const hasActiveFilters =
    searchQuery !== '' ||
    roleFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFilter !== 'all' ||
    sortBy !== 'date_desc';

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
    setSortBy('date_desc');
  };

  // Currently opened report in details view
  const activeSelectedReport = useMemo(() => {
    if (!selectedReportId) return null;
    return reports.find((r) => r.id === selectedReportId) || null;
  }, [reports, selectedReportId]);

  // Tickets referenced by the active report (by ID or ticket number)
  const relatedTickets = useMemo(() => {
    if (!activeSelectedReport) return [];
    const ids = activeSelectedReport.relatedTicketIds || [];
    const nums = activeSelectedReport.relatedTicketNumbers || [];
    if (ids.length === 0 && nums.length === 0) return [];
    return tickets.filter(
      (t) => ids.includes(t.id) || nums.includes(t.ticketNumber)
    );
  }, [tickets, activeSelectedReport]);

  // Any relatedTicketNumbers that don't resolve to a ticket object in state
  const unresolvedTicketNumbers = useMemo(() => {
    if (!activeSelectedReport?.relatedTicketNumbers?.length) return [];
    const resolvedSet = new Set(relatedTickets.map((t) => t.ticketNumber));
    return activeSelectedReport.relatedTicketNumbers.filter((n) => !resolvedSet.has(n));
  }, [activeSelectedReport, relatedTickets]);

  // Leads referenced by the active report
  const relatedLeads = useMemo(() => {
    if (!activeSelectedReport || !activeSelectedReport.relatedLeadIds) return [];
    return leads.filter((l) => activeSelectedReport.relatedLeadIds?.includes(l.id));
  }, [leads, activeSelectedReport]);

  // 3. Approval Workflow Handlers
  const handleConfirmApproval = () => {
    if (!approveConfirmReport) return;
    const result = approveReport(approveConfirmReport.id, 'Rajesh Sharma (Admin)');
    if (result.success) {
      showNotification('success', result.message);
    }
    setApproveConfirmReport(null);
  };

  const handleConfirmRequestChanges = () => {
    if (!requestChangesReport) return;
    if (!changeFeedbackInput.trim()) {
      setFeedbackError('Please enter feedback explaining the required changes.');
      return;
    }

    const result = requestChanges(
      requestChangesReport.id,
      changeFeedbackInput.trim(),
      'Rajesh Sharma (Admin)'
    );

    if (result.success) {
      showNotification('info', result.message);
    }

    setRequestChangesReport(null);
    setChangeFeedbackInput('');
    setFeedbackError('');
  };

  // Admin Review Status Badge Helper
  const renderReportStatusBadge = (status: ReportStatus) => {
    switch (status) {
      case 'submitted':
        return (
          <Badge variant="gold" size="sm" className="font-medium">
            Submitted
          </Badge>
        );
      case 'approved':
        return (
          <Badge variant="success" size="sm" className="font-medium">
            Approved
          </Badge>
        );
      case 'changes_requested':
        return (
          <Badge variant="danger" size="sm" className="font-medium">
            Changes Requested
          </Badge>
        );
      default:
        return (
          <Badge variant="neutral" size="sm">
            {String(status).replace(/_/g, ' ')}
          </Badge>
        );
    }
  };

  // Technician Work Outcome Badge Helper (distinct from Admin review status)
  const renderWorkOutcomeBadge = (outcome?: DailyWorkReportStatus) => {
    switch (outcome) {
      case 'COMPLETED':
        return (
          <Badge variant="success" size="sm" className="font-medium">
            Completed
          </Badge>
        );
      case 'IN_PROGRESS':
        return (
          <Badge variant="info" size="sm" className="font-medium">
            In Progress
          </Badge>
        );
      case 'FOLLOW_UP_REQUIRED':
        return (
          <Badge variant="gold" size="sm" className="font-medium">
            Follow-up Required
          </Badge>
        );
      default:
        return <span className="text-xs text-[#98A2B3]">—</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {notification && (
        <div
          className={cn(
            'p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all animate-fadeIn shadow-xs',
            notification.type === 'success'
              ? 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]'
              : 'bg-[#EFF8FF] border-[#B2DDFF] text-[#175CD3]'
          )}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="p-1 hover:opacity-75 transition-opacity"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        title="Reports"
        description="View service reports and daily work updates from your team"
        actions={
          <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#EAECF0]">
            <button
              type="button"
              onClick={() => handleTabChange('analytics')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                activeTab === 'analytics'
                  ? 'bg-[#001735] text-white shadow-xs'
                  : 'text-[#667085] hover:text-[#001735]'
              )}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Analytics
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('daily_reports')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                activeTab === 'daily_reports'
                  ? 'bg-[#001735] text-white shadow-xs'
                  : 'text-[#667085] hover:text-[#001735]'
              )}
            >
              <FileText className="w-3.5 h-3.5" />
              Daily Reports
            </button>
          </div>
        }
      />

      {activeTab === 'analytics' ? (
        <ReportsAnalyticsSection />
      ) : (
        <>
      {/* 4 Compact Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Reports"
          value={totalReportsCount}
          subtitle={
            dateFilter === 'all'
              ? 'All reports submitted'
              : `Logged on ${formatDate(dateFilter)}`
          }
          icon={<FileText className="w-[18px] h-[18px]" />}
          accentColor="navy"
        />
        <KpiCard
          title="Pending Review"
          value={pendingReviewCount}
          subtitle="Awaiting admin decision"
          icon={<Clock className="w-[18px] h-[18px]" />}
          accentColor="warning"
        />
        <KpiCard
          title="Approved"
          value={approvedCount}
          subtitle="Verified and signed off"
          icon={<FileCheck className="w-[18px] h-[18px]" />}
          accentColor="success"
        />
        <KpiCard
          title="Changes Requested"
          value={changesRequestedCount}
          subtitle="Returned with feedback"
          icon={<AlertCircle className="w-[18px] h-[18px]" />}
          accentColor="danger"
        />
      </div>

      {/* Search and Filters Card */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          {/* Search Input */}
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search report ID, employee, ticket, or customer..."
              aria-label="Search reports"
              className="w-full h-9 pl-9 pr-8 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#667085] hover:text-[#001735] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Date Filter */}
          <div className="lg:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by Report Date"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Dates</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {formatDate(d)}
                </option>
              ))}
            </select>
          </div>

          {/* Role Filter */}
          <div className="lg:col-span-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | 'technician' | 'salesperson')}
              aria-label="Filter by Employee Role"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Roles</option>
              <option value="technician">Technician</option>
              <option value="salesperson">Salesperson</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
              aria-label="Filter by Report Status"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="changes_requested">Changes Requested</option>
            </select>
          </div>

          {/* Sort Order */}
          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort reports"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Results Count & Clear Filters */}
        <div className="flex items-center justify-between text-xs text-[#667085] pt-2 border-t border-[#F0F2F5]">
          <span>
            Showing <strong className="text-[#001735]">{filteredReports.length}</strong> of{' '}
            {reports.length} reports
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-[#C48E28] hover:text-[#001735] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Filters
            </button>
          )}
        </div>
      </Card>

      {/* Reports Table / Mobile Cards */}
      <Card>
        {filteredReports.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Daily Reports Found"
              description={
                hasActiveFilters
                  ? 'No submitted reports match your current filter or search criteria. Try adjusting filters.'
                  : 'No field or sales activity reports have been submitted yet.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset All Filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile / Small Tablet Card List */}
            <div className="md:hidden divide-y divide-[#F0F2F5]">
              {filteredReports.map((report) => (
                <div
                  key={report.id}
                  onClick={() => setSelectedReportId(report.id)}
                  className="p-4 space-y-3 hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#001735] text-[#F2C66D] font-bold text-xs flex items-center justify-center shrink-0">
                        {report.employeeName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#001735]">
                            {report.reportCode}
                          </span>
                          <span className="text-[11px] text-[#667085] capitalize">
                            {report.employeeRole}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#001735] truncate">
                          {report.employeeName}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">{renderReportStatusBadge(report.status)}</div>
                  </div>

                  <p className="text-xs text-[#475467] line-clamp-2 leading-relaxed">
                    {report.activitiesSummary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#667085]">
                    {report.workOutcomeStatus && (
                      <span className="inline-flex items-center gap-1">
                        <span>Outcome:</span>
                        {renderWorkOutcomeBadge(report.workOutcomeStatus)}
                      </span>
                    )}
                    {report.totalJobsCompleted != null && (
                      <span>{report.totalJobsCompleted} jobs</span>
                    )}
                    {report.hoursSpent != null && (
                      <span>{report.hoursSpent}h</span>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11px] text-[#667085]">
                      {formatDate(report.date)} • {report.submissionTime}
                    </span>
                    <Button
                      variant={report.status === 'submitted' ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedReportId(report.id)}
                      className="h-8 px-3 text-xs"
                      icon={<Eye className="w-3.5 h-3.5" />}
                    >
                      {report.status === 'submitted' ? 'Review' : 'View'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAECF0] bg-[#F8F9FB] text-xs font-semibold text-[#667085]">
                    <th className="py-3.5 px-4 whitespace-nowrap">Report ID</th>
                    <th className="py-3.5 px-4">Employee</th>
                    <th className="py-3.5 px-3">Role</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Report Date</th>
                    <th className="py-3.5 px-4">Activities Summary</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Jobs / Hours</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Work Outcome</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Review Status</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5] text-[13px] text-[#001735]">
                  {filteredReports.map((report) => (
                    <tr
                      key={report.id}
                      className="hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer group"
                      onClick={() => setSelectedReportId(report.id)}
                    >
                      {/* Report ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-xs text-[#001735] group-hover:text-[#C48E28] transition-colors">
                          {report.reportCode}
                        </span>
                      </td>

                      {/* Employee */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#001735] text-[#F2C66D] font-bold text-xs flex items-center justify-center shrink-0">
                            {report.employeeName.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-[#001735]">
                              {report.employeeName}
                            </div>
                            <div className="text-[11px] text-[#667085]">
                              {report.employeeId}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {report.employeeRole === 'technician' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#001735] bg-[#001735]/[0.05] px-2.5 py-0.5 rounded-full">
                            <Wrench className="w-3 h-3 text-[#DDA746]" /> Technician
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0369A1] bg-[#EFF8FF] px-2.5 py-0.5 rounded-full">
                            <Briefcase className="w-3 h-3 text-[#0369A1]" /> Salesperson
                          </span>
                        )}
                      </td>

                      {/* Report Date */}
                      <td className="py-3.5 px-3 text-xs text-[#475467] whitespace-nowrap">
                        {formatDate(report.date)}
                      </td>

                      {/* Activities Summary */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-xs text-[#475467] truncate" title={report.activitiesSummary}>
                          {report.activitiesSummary}
                        </p>
                      </td>

                      {/* Jobs / Hours */}
                      <td className="py-3.5 px-3 text-xs text-[#667085] whitespace-nowrap">
                        {report.totalJobsCompleted != null || report.hoursSpent != null ? (
                          <span>
                            {report.totalJobsCompleted != null ? `${report.totalJobsCompleted} jobs` : '—'}
                            {' · '}
                            {report.hoursSpent != null ? `${report.hoursSpent}h` : '—'}
                          </span>
                        ) : (
                          report.submissionTime
                        )}
                      </td>

                      {/* Technician Work Outcome (distinct from Admin review status) */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {renderWorkOutcomeBadge(report.workOutcomeStatus)}
                      </td>

                      {/* Admin Review Status Badge */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {renderReportStatusBadge(report.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant={report.status === 'submitted' ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setSelectedReportId(report.id)}
                          className="h-8 px-3 text-xs"
                          icon={<Eye className="w-3.5 h-3.5" />}
                        >
                          {report.status === 'submitted' ? 'Review' : 'View'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
        </>
      )}

      {/* Report Details Slide-over Drawer */}
      {activeSelectedReport && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end transition-opacity animate-fadeIn"
          onClick={() => setSelectedReportId(null)}
        >
          <div
            className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-slideInRight"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#E4E7EC] bg-[#001735] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#001126] border border-[#F2C66D]/30 text-[#F2C66D] font-bold text-sm flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-white">{activeSelectedReport.reportCode}</h3>
                    <Badge variant="gold" size="sm">
                      {activeSelectedReport.employeeRole}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#98A2B3] flex items-center gap-2 mt-0.5">
                    <span>{activeSelectedReport.employeeName}</span>
                    <span>•</span>
                    <span>{formatDate(activeSelectedReport.date)} at {activeSelectedReport.submissionTime}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReportId(null)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-white hover:bg-white/10 transition-colors"
                title="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Status & Review Action Callout */}
              <div className="bg-[#F7F8FA] rounded-xl p-4 border border-[#E4E7EC] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider block mb-1">
                      Admin Review Status
                    </span>
                    {renderReportStatusBadge(activeSelectedReport.status)}
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider block mb-1">
                      Technician Work Outcome
                    </span>
                    {renderWorkOutcomeBadge(activeSelectedReport.workOutcomeStatus)}
                  </div>
                </div>
                <p className="text-[11px] text-[#667085]">
                  Approving or requesting changes updates only the Admin review status. The technician’s work outcome and linked ticket statuses remain unchanged.
                </p>

                {/* If submitted, show review actions */}
                {activeSelectedReport.status === 'submitted' ? (
                  <div className="pt-2 border-t border-[#E4E7EC] flex items-center gap-2.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setApproveConfirmReport(activeSelectedReport)}
                      className="flex-1 bg-[#027A48] hover:bg-[#05603A] text-white text-xs"
                      icon={<Check className="w-3.5 h-3.5" />}
                    >
                      Approve Report
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setRequestChangesReport(activeSelectedReport);
                        setChangeFeedbackInput('');
                        setFeedbackError('');
                      }}
                      className="flex-1 text-xs border-[#FDA29B] text-[#B42318] hover:bg-[#FEF3F2]"
                      icon={<AlertCircle className="w-3.5 h-3.5" />}
                    >
                      Request Changes
                    </Button>
                  </div>
                ) : (
                  /* If already reviewed, display review history */
                  <div className="pt-2 border-t border-[#E4E7EC] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[#667085] text-[11px]">
                      <span>Reviewed by: <strong>{activeSelectedReport.reviewDetails?.reviewedBy || 'Admin'}</strong></span>
                      <span>{activeSelectedReport.reviewDetails?.reviewedAt ? formatDateTime(activeSelectedReport.reviewDetails.reviewedAt) : ''}</span>
                    </div>
                    {activeSelectedReport.reviewDetails?.feedback && (
                      <div className="p-3 rounded-lg bg-white border border-[#E4E7EC] text-xs text-[#344054] mt-1">
                        <span className="font-semibold text-[#001735] block mb-0.5">Reviewer Feedback:</span>
                        <p className="leading-relaxed">{activeSelectedReport.reviewDetails.feedback}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Report Title & Employee Profile Card */}
              <div className="bg-white rounded-xl p-4 border border-[#E4E7EC] space-y-3">
                <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider">
                  Report Summary
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#001735]">{activeSelectedReport.title}</h4>
                  <p className="text-xs text-[#475467] mt-1 leading-relaxed">
                    {activeSelectedReport.activitiesSummary}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#F2F4F7] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[#667085] text-[11px] block">Submitting Employee</span>
                    <span className="font-semibold text-[#001735] mt-0.5 block">
                      {activeSelectedReport.employeeName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Report Date</span>
                    <span className="text-[#172033] mt-0.5 block">
                      {formatDate(activeSelectedReport.date)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Jobs Completed</span>
                    <span className="font-semibold text-[#001735] mt-0.5 block">
                      {activeSelectedReport.totalJobsCompleted ?? '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Hours Spent</span>
                    <span className="font-semibold text-[#001735] mt-0.5 block">
                      {activeSelectedReport.hoursSpent != null
                        ? `${activeSelectedReport.hoursSpent} hrs`
                        : activeSelectedReport.workingHours || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Activities Completed */}
              <div className="bg-white rounded-xl p-4 border border-[#E4E7EC] space-y-3">
                <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#027A48]" />
                  Activities Completed ({activeSelectedReport.activities?.length || 0})
                </div>
                <ul className="space-y-2 text-xs text-[#344054]">
                  {activeSelectedReport.activities?.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#ECFDF3] text-[#027A48] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Related Tickets (for Technicians) */}
              {(relatedTickets.length > 0 || unresolvedTicketNumbers.length > 0) && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider flex items-center gap-1.5">
                    <TicketIcon className="w-3.5 h-3.5 text-[#DDA746]" />
                    Associated Service Tickets ({relatedTickets.length + unresolvedTicketNumbers.length})
                  </div>
                  <div className="space-y-2">
                    {relatedTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="p-3 rounded-xl border border-[#E4E7EC] bg-white hover:border-[#DDA746] transition-all flex items-center justify-between text-xs cursor-pointer group"
                        onClick={() =>
                          navigate(`/admin/tickets?ticket=${encodeURIComponent(ticket.ticketNumber)}`)
                        }
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#001735]">{ticket.ticketNumber}</span>
                            <Badge variant={ticket.status === 'resolved' || ticket.status === 'closed' ? 'success' : 'gold'} size="sm">
                              {ticket.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="font-medium text-[#172033] mt-0.5">{ticket.issue || ticket.title}</div>
                          <div className="text-[11px] text-[#667085] mt-0.5">
                            {ticket.customerName} • {ticket.address.split(',')[0]}
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/admin/tickets?ticket=${encodeURIComponent(ticket.ticketNumber)}`);
                          }}
                          className="text-xs py-1 px-2 h-auto text-[#001735] shrink-0"
                          icon={<ExternalLink className="w-3 h-3" />}
                        >
                          Open Ticket
                        </Button>
                      </div>
                    ))}
                    {unresolvedTicketNumbers.map((num) => (
                      <div
                        key={num}
                        className="p-2.5 rounded-xl border border-dashed border-[#E4E7EC] bg-[#F7F8FA] text-xs flex items-center justify-between"
                      >
                        <span className="font-mono font-semibold text-[#001735]">{num}</span>
                        <span className="text-[11px] text-[#667085]">Referenced ticket number</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Leads (for Salespeople) */}
              {relatedLeads.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#175CD3]" />
                    Associated Installation Leads ({relatedLeads.length})
                  </div>
                  <div className="space-y-2">
                    {relatedLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="p-3 rounded-xl border border-[#E4E7EC] bg-white hover:border-[#175CD3] transition-all flex items-center justify-between text-xs cursor-pointer group"
                        onClick={() => setInspectedLead(lead)}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#001735]">{lead.leadNumber}</span>
                            <Badge variant={lead.status === 'won' ? 'success' : 'gold'} size="sm">
                              {lead.status.replace(/_/g, ' ')}
                            </Badge>
                          </div>
                          <div className="font-medium text-[#172033] mt-0.5">{lead.customerName}</div>
                          <div className="text-[11px] text-[#667085] mt-0.5">
                            {lead.estimatedCapacityKw} kW {lead.propertyType} • {lead.location}
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setInspectedLead(lead)}
                          className="text-xs py-1 px-2 h-auto text-[#001735] shrink-0"
                          icon={<ExternalLink className="w-3 h-3" />}
                        >
                          View Lead
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pending Work & Problems Encountered */}
              {(activeSelectedReport.pendingWork ||
                (activeSelectedReport.pendingTasks && activeSelectedReport.pendingTasks.length > 0) ||
                activeSelectedReport.problemsEncountered ||
                activeSelectedReport.blockers) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {(activeSelectedReport.pendingWork ||
                    (activeSelectedReport.pendingTasks && activeSelectedReport.pendingTasks.length > 0)) && (
                    <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-white space-y-1.5">
                      <span className="font-semibold text-[#001735] uppercase text-[10px] tracking-wider block">
                        Pending Work / Next Tasks
                      </span>
                      {activeSelectedReport.pendingWork && (
                        <p className="text-xs text-[#344054] leading-relaxed">
                          {activeSelectedReport.pendingWork}
                        </p>
                      )}
                      {activeSelectedReport.pendingTasks && activeSelectedReport.pendingTasks.length > 0 && (
                        <ul className="list-disc list-inside text-xs text-[#344054] space-y-1">
                          {activeSelectedReport.pendingTasks.map((t, i) => (
                            <li key={i} className="leading-relaxed">{t}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {(activeSelectedReport.problemsEncountered || activeSelectedReport.blockers) && (
                    <div className="p-3.5 rounded-xl border border-[#FEDF89] bg-[#FFFAEB]/50 space-y-1.5">
                      <span className="font-semibold text-[#B54708] uppercase text-[10px] tracking-wider flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Problems Encountered
                      </span>
                      <p className="text-xs text-[#344054] leading-relaxed">
                        {activeSelectedReport.problemsEncountered || activeSelectedReport.blockers}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Additional Notes */}
              {activeSelectedReport.notes && (
                <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F7F8FA] text-xs space-y-1">
                  <span className="font-semibold text-[#001735] uppercase text-[10px] tracking-wider block">
                    Additional Notes
                  </span>
                  <p className="text-xs text-[#344054] leading-relaxed">
                    {activeSelectedReport.notes}
                  </p>
                </div>
              )}

              {/* Attachments & Photo Evidence */}
              {(() => {
                const structured = activeSelectedReport.attachments || [];
                const structuredUris = new Set(structured.map((a) => a.uri));
                const legacy = (activeSelectedReport.attachedImages || []).filter(
                  (uri) => !structuredUris.has(uri)
                );
                const totalCount = structured.length + legacy.length;

                return (
                  <div className="space-y-2.5">
                    <span className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#DDA746]" />
                      Attachments & Photo Evidence ({totalCount})
                    </span>

                    {totalCount === 0 ? (
                      <div className="py-6 px-4 rounded-xl border border-dashed border-[#EAECF0] bg-[#F5F6F8] text-center text-xs text-[#667085]">
                        No attachments or photo evidence submitted with this report.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {structured.map((att) => {
                          const key = `att_${att.id}`;
                          const showImg =
                            isImageMimeOrUri(att.mimeType, att.uri) && !brokenImageKeys[key];
                          const sizeLabel = formatFileSize(att.sizeBytes);

                          return (
                            <div
                              key={att.id}
                              className="rounded-xl overflow-hidden border border-[#EAECF0] bg-white"
                            >
                              {showImg ? (
                                <div
                                  className="relative aspect-video bg-[#F5F6F8] cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => setPreviewImage(att.uri)}
                                >
                                  <img
                                    src={att.uri}
                                    alt={att.caption || att.name || 'Report attachment'}
                                    className="w-full h-full object-cover"
                                    onError={() =>
                                      setBrokenImageKeys((prev) => ({ ...prev, [key]: true }))
                                    }
                                  />
                                  <span className="absolute bottom-1.5 right-1.5 bg-[#001735]/75 text-white text-[10px] px-2 py-0.5 rounded-full">
                                    Enlarge
                                  </span>
                                </div>
                              ) : (
                                <div className="aspect-video bg-[#F5F6F8] flex flex-col items-center justify-center px-3 text-center text-[#667085]">
                                  <FileText className="w-6 h-6 text-[#98A2B3] mb-1" />
                                  <span className="text-[11px] font-medium truncate max-w-full">
                                    {att.name || 'Attachment file'}
                                  </span>
                                  <span className="text-[10px] text-[#98A2B3]">
                                    Preview unavailable
                                  </span>
                                </div>
                              )}
                              <div className="p-2.5 space-y-0.5 text-[11px]">
                                <div
                                  className="font-semibold text-[#001735] truncate"
                                  title={att.name || att.caption || att.id}
                                >
                                  {att.name || att.caption || 'Attachment'}
                                </div>
                                {att.caption && att.name && (
                                  <p className="text-[#475467] truncate" title={att.caption}>
                                    {att.caption}
                                  </p>
                                )}
                                <div className="text-[10px] text-[#667085] flex flex-wrap items-center gap-1.5">
                                  {att.mimeType && <span>{att.mimeType}</span>}
                                  {sizeLabel && <span>· {sizeLabel}</span>}
                                  {att.addedAt && <span>· {formatDate(att.addedAt)}</span>}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {legacy.map((img, i) => {
                          const key = `leg_${activeSelectedReport.id}_${i}`;
                          const isBroken = brokenImageKeys[key];

                          return (
                            <div
                              key={key}
                              className="relative rounded-xl overflow-hidden border border-[#EAECF0] aspect-video bg-[#F5F6F8]"
                            >
                              {!isBroken ? (
                                <div
                                  className="w-full h-full cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => setPreviewImage(img)}
                                >
                                  <img
                                    src={img}
                                    alt={`Report attachment ${i + 1}`}
                                    className="w-full h-full object-cover"
                                    onError={() =>
                                      setBrokenImageKeys((prev) => ({ ...prev, [key]: true }))
                                    }
                                  />
                                  <span className="absolute bottom-1.5 right-1.5 bg-[#001735]/75 text-white text-[10px] px-2 py-0.5 rounded-full">
                                    Enlarge
                                  </span>
                                </div>
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-[#667085] text-[11px]">
                                  <ImageIcon className="w-5 h-5 text-[#98A2B3] mb-1" />
                                  <span>Image unavailable</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#E4E7EC] bg-[#F7F8FA] flex items-center justify-between shrink-0">
              <span className="text-xs text-[#667085]">
                Status: <strong className="capitalize text-[#172033]">{activeSelectedReport.status.replace(/_/g, ' ')}</strong>
              </span>
              <Button variant="outline" size="sm" onClick={() => setSelectedReportId(null)}>
                Close Drawer
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation Modal */}
      <Modal
        isOpen={!!approveConfirmReport}
        onClose={() => setApproveConfirmReport(null)}
        title="Approve Daily Activity Report"
        description="Verify completion of logged activities and confirm administrative sign-off"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setApproveConfirmReport(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmApproval}
              className="bg-[#027A48] hover:bg-[#05603A] text-white"
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              Confirm Approval
            </Button>
          </div>
        }
      >
        {approveConfirmReport && (
          <div className="space-y-3 text-xs text-[#344054]">
            <div className="p-3.5 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6] text-[#027A48] flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#027A48]" />
              <div>
                <p className="font-bold text-xs">Verify Report Activities</p>
                <p className="text-[11px] mt-0.5 leading-relaxed">
                  Approve <strong>{approveConfirmReport.reportCode}</strong> submitted by{' '}
                  <strong>{approveConfirmReport.employeeName}</strong> for {formatDate(approveConfirmReport.date)}.
                </p>
              </div>
            </div>
            <p className="text-[11px] text-[#667085] leading-relaxed">
              This action marks only the Admin review status as approved by <strong>Rajesh Sharma (Admin)</strong>. The technician’s work outcome and linked ticket statuses will not be changed.
            </p>
          </div>
        )}
      </Modal>

      {/* Request Changes Modal */}
      <Modal
        isOpen={!!requestChangesReport}
        onClose={() => {
          setRequestChangesReport(null);
          setChangeFeedbackInput('');
          setFeedbackError('');
        }}
        title="Request Report Corrections"
        description="Provide clear feedback detailing required adjustments or missing documentation"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRequestChangesReport(null);
                setChangeFeedbackInput('');
                setFeedbackError('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmRequestChanges}
              className="bg-[#B42318] hover:bg-[#912018] text-white"
            >
              Send Feedback & Request Changes
            </Button>
          </div>
        }
      >
        {requestChangesReport && (
          <div className="space-y-3 text-xs text-[#344054]">
            <p className="leading-relaxed">
              Please enter review feedback for <strong>{requestChangesReport.employeeName}</strong> ({requestChangesReport.reportCode}):
            </p>
            <textarea
              value={changeFeedbackInput}
              onChange={(e) => {
                setChangeFeedbackInput(e.target.value);
                if (feedbackError) setFeedbackError('');
              }}
              placeholder="e.g. Please attach signal strength readings, clarify inverter error codes, or verify client signature..."
              rows={4}
              className={cn(
                'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#DDA746]',
                feedbackError ? 'border-red-500' : 'border-[#E4E7EC]'
              )}
            />
            {feedbackError && <p className="text-[11px] text-red-600">{feedbackError}</p>}
          </div>
        )}
      </Modal>

      {/* Lead Details Inspection Modal (reused from lead inspection workflow) */}
      <Modal
        isOpen={!!inspectedLead}
        onClose={() => setInspectedLead(null)}
        title={`Referenced Lead — ${inspectedLead?.leadNumber || ''}`}
        description="Associated customer installation opportunity overview"
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end w-full">
            <Button variant="outline" size="sm" onClick={() => setInspectedLead(null)}>
              Close Lead
            </Button>
          </div>
        }
      >
        {inspectedLead && (
          <div className="space-y-3.5 text-xs">
            <div className="p-3 bg-[#F7F8FA] rounded-xl border border-[#E4E7EC] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#667085] uppercase">Customer Project</span>
                <div className="font-bold text-[#001735] text-sm">{inspectedLead.customerName}</div>
              </div>
              <Badge variant={inspectedLead.status === 'won' ? 'success' : 'gold'}>
                {inspectedLead.status.replace(/_/g, ' ')}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#667085] text-[11px] block">System Capacity</span>
                <span className="font-semibold text-[#001735] mt-0.5 block">
                  {inspectedLead.estimatedCapacityKw} kW ({inspectedLead.propertyType})
                </span>
              </div>
              <div>
                <span className="text-[#667085] text-[11px] block">Location</span>
                <span className="text-[#475467] mt-0.5 block">{inspectedLead.location}</span>
              </div>
            </div>

            <div className="p-3 bg-white rounded-xl border border-[#E4E7EC] text-xs">
              <span className="text-[#667085] text-[11px] block mb-1">Customer Requirements</span>
              <p className="text-[#344054] leading-relaxed">{inspectedLead.requirements || 'Standard solar feasibility.'}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Image Preview Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-2" onClick={(e) => e.stopPropagation()}>
            <img src={previewImage} alt="Report Attachment Full View" className="w-full h-auto max-h-[80vh] object-contain rounded-xl" />
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 bg-black/60 text-white p-2 rounded-full hover:bg-black transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
