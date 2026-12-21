import React, { useMemo, useState } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { KpiCard } from '../ui/KpiCard';
import {
  Ticket as TicketIcon,
  Users,
  Wrench,
  Target,
  BarChart3,
  Zap,
  IndianRupee,
  Clock,
} from 'lucide-react';
import { useTickets } from '../../context/useTickets';
import { useCustomers } from '../../context/useCustomers';
import { useLeads } from '../../context/useLeads';
import { useTeam } from '../../context/useTeam';
import { formatCurrency } from '../../utils/formatters';
import { cn } from '../../utils/cn';

type DateRangeKey = 'all' | '7d' | '30d';

interface BarItem {
  label: string;
  value: number;
  colorClass: string;
  sublabel?: string;
}

const DATE_RANGE_OPTIONS: { value: DateRangeKey; label: string }[] = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function isWithinRange(dateStr: string | undefined, range: DateRangeKey, nowMs: number): boolean {
  if (range === 'all') return true;
  if (!dateStr) return false;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return false;
  const days = range === '7d' ? 7 : 30;
  return nowMs - ts <= days * MS_PER_DAY;
}

const DistributionBars: React.FC<{
  title: string;
  subtitle: string;
  items: BarItem[];
  emptyMessage?: string;
}> = ({ title, subtitle, items, emptyMessage = 'No data available for this period.' }) => {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#001735]">{title}</h3>
          <p className="text-xs text-[#667085] mt-0.5">{subtitle}</p>
        </div>
        <span className="text-xs font-semibold text-[#001735] bg-[#F5F6F8] border border-[#EAECF0] px-2.5 py-0.5 rounded-full whitespace-nowrap">
          Total: {total}
        </span>
      </div>

      {total === 0 ? (
        <div className="py-8 text-center text-xs text-[#667085] border border-dashed border-[#EAECF0] rounded-xl bg-[#F5F6F8]">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const widthPct = Math.round((item.value / maxVal) * 100);
            const sharePct = Math.round((item.value / total) * 100);
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#172033] font-medium truncate">{item.label}</span>
                  <span className="text-[#667085] whitespace-nowrap">
                    <strong className="text-[#001735]">{item.value}</strong>
                    {item.sublabel ? ` (${item.sublabel})` : ` (${sharePct}%)`}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F2F4F7] overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-300', item.colorClass)}
                    style={{ width: item.value > 0 ? `${Math.max(widthPct, 2)}%` : '0%' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export const ReportsAnalyticsSection: React.FC = () => {
  const { tickets, technicians } = useTickets();
  const { customers, installations } = useCustomers();
  const { leads } = useLeads();
  const { salespeople } = useTeam();

  const [dateRange, setDateRange] = useState<DateRangeKey>('all');

  const [nowMs] = useState(() => Date.now());

  // Date-filtered tickets & leads
  const filteredTickets = useMemo(
    () => tickets.filter((t) => isWithinRange(t.createdAt, dateRange, nowMs)),
    [tickets, dateRange, nowMs]
  );

  const filteredLeads = useMemo(
    () => leads.filter((l) => isWithinRange(l.createdAt, dateRange, nowMs)),
    [leads, dateRange, nowMs]
  );

  // 1. Service ticket metrics (6-status lifecycle; closed excluded from active)
  const ticketStats = useMemo(() => {
    const open = filteredTickets.filter(
      (t) => t.status === 'open' || t.status === 'pending_approval'
    ).length;
    const assigned = filteredTickets.filter((t) => t.status === 'assigned').length;
    const inProgress = filteredTickets.filter((t) => t.status === 'in_progress').length;
    const awaitingReview = filteredTickets.filter((t) => t.status === 'awaiting_review').length;
    const resolved = filteredTickets.filter((t) => t.status === 'resolved').length;
    const closed = filteredTickets.filter((t) => t.status === 'closed').length;
    const active = open + assigned + inProgress + awaitingReview;
    return {
      total: filteredTickets.length,
      open,
      assigned,
      inProgress,
      awaitingReview,
      resolved,
      closed,
      active,
    };
  }, [filteredTickets]);

  const ticketCategoryItems = useMemo<BarItem[]>(() => {
    const counts = new Map<string, number>();
    filteredTickets.forEach((t) => {
      const key = t.category || 'Uncategorized';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const colors = ['bg-[#001735]', 'bg-[#DDA746]', 'bg-[#0369A1]', 'bg-[#15803D]', 'bg-[#667085]'];
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], idx) => ({
        label,
        value,
        colorClass: colors[idx % colors.length],
      }));
  }, [filteredTickets]);

  // 2. Customers & Installations (current snapshot)
  const installationStats = useMemo(() => {
    const active = installations.filter((i) => i.status === 'ACTIVE').length;
    const underMaintenance = installations.filter((i) => i.status === 'UNDER_MAINTENANCE').length;
    const inactive = installations.filter((i) => i.status === 'INACTIVE').length;
    const pendingInspection = installations.filter((i) => i.status === 'PENDING_INSPECTION').length;
    const totalCapacityKw = installations.reduce((sum, i) => sum + (i.capacityKw || 0), 0);
    return {
      totalCustomers: customers.length,
      totalInstallations: installations.length,
      active,
      underMaintenance,
      inactive,
      pendingInspection,
      totalCapacityKw: Math.round(totalCapacityKw * 10) / 10,
    };
  }, [customers, installations]);

  // 3. Technician Performance (current snapshot)
  const techStats = useMemo(() => {
    const available = technicians.filter((t) => t.status === 'available').length;
    const onSite = technicians.filter((t) => t.status === 'on_site').length;
    const busy = technicians.filter((t) => t.status === 'busy').length;
    const offDuty = technicians.filter((t) => t.status === 'unavailable').length;
    const activeWorkload = technicians.reduce((sum, t) => sum + (t.activeTicketsCount || 0), 0);
    const maxCombinedCapacity = technicians.reduce((sum, t) => sum + (t.maxCapacity || 0), 0);
    const withAvg = technicians.filter(
      (t) => typeof t.avgResolutionHours === 'number' && t.avgResolutionHours > 0
    );
    const avgResolutionHours =
      withAvg.length > 0
        ? Math.round(
            (withAvg.reduce((sum, t) => sum + (t.avgResolutionHours || 0), 0) / withAvg.length) *
              10
          ) / 10
        : null;
    return {
      total: technicians.length,
      available,
      onSite,
      busy,
      offDuty,
      activeWorkload,
      maxCombinedCapacity,
      avgResolutionHours,
    };
  }, [technicians]);

  // 4. Leads & Sales (lead metrics date-filtered; salesperson revenue/target current snapshot)
  const leadStats = useMemo(() => {
    const newCount = filteredLeads.filter((l) => l.status === 'new').length;
    const contacted = filteredLeads.filter((l) => l.status === 'contacted').length;
    const followUp = filteredLeads.filter((l) => l.status === 'follow_up').length;
    const qualified = filteredLeads.filter((l) => l.status === 'qualified').length;
    const surveyOrQuoted = filteredLeads.filter(
      (l) =>
        l.status === 'site_visit_scheduled' ||
        l.status === 'site_visit' ||
        l.status === 'survey_scheduled' ||
        l.status === 'quotation_sent' ||
        l.status === 'proposal_sent' ||
        l.status === 'negotiation'
    ).length;
    const won = filteredLeads.filter((l) => l.status === 'won').length;
    const lost = filteredLeads.filter((l) => l.status === 'lost').length;
    const rejected = filteredLeads.filter((l) => l.status === 'rejected').length;

    const estimatedPipelineInr = filteredLeads
      .filter((l) => l.status !== 'lost' && l.status !== 'rejected' && l.status !== 'won')
      .reduce((sum, l) => sum + (l.estimatedValueInr && l.estimatedValueInr > 0 ? l.estimatedValueInr : 0), 0);

    return {
      total: filteredLeads.length,
      newCount,
      contacted,
      followUp,
      qualified,
      surveyOrQuoted,
      won,
      lost,
      rejected,
      estimatedPipelineInr,
    };
  }, [filteredLeads]);

  const salesSnapshot = useMemo(() => {
    const monthlyRevenueInr = salespeople.reduce((sum, sp) => sum + (sp.monthlyRevenueInr ?? 0), 0);
    const monthlyTargetInr = salespeople.reduce((sum, sp) => sum + (sp.monthlyTargetInr ?? 0), 0);
    const achievementPct =
      monthlyTargetInr > 0 ? Math.round((monthlyRevenueInr / monthlyTargetInr) * 100) : null;
    return { monthlyRevenueInr, monthlyTargetInr, achievementPct };
  }, [salespeople]);

  const ticketStatusBars: BarItem[] = [
    { label: 'Open / Raised', value: ticketStats.open, colorClass: 'bg-[#667085]' },
    { label: 'Assigned', value: ticketStats.assigned, colorClass: 'bg-[#0369A1]' },
    { label: 'In Progress', value: ticketStats.inProgress, colorClass: 'bg-[#DDA746]' },
    { label: 'Awaiting Admin Review', value: ticketStats.awaitingReview, colorClass: 'bg-[#F2C66D]' },
    { label: 'Resolved', value: ticketStats.resolved, colorClass: 'bg-[#15803D]' },
    { label: 'Closed', value: ticketStats.closed, colorClass: 'bg-[#001735]' },
  ];

  const leadStatusBars: BarItem[] = [
    { label: 'New', value: leadStats.newCount, colorClass: 'bg-[#667085]' },
    { label: 'Contacted', value: leadStats.contacted, colorClass: 'bg-[#0369A1]' },
    { label: 'Follow Up', value: leadStats.followUp, colorClass: 'bg-[#0284C7]' },
    { label: 'Qualified', value: leadStats.qualified, colorClass: 'bg-[#DDA746]' },
    { label: 'Survey / Quoted', value: leadStats.surveyOrQuoted, colorClass: 'bg-[#F2C66D]' },
    { label: 'Won', value: leadStats.won, colorClass: 'bg-[#15803D]' },
    { label: 'Lost', value: leadStats.lost, colorClass: 'bg-[#B91C1C]' },
    { label: 'Rejected', value: leadStats.rejected, colorClass: 'bg-[#991B1B]' },
  ];

  const installationStatusBars: BarItem[] = [
    { label: 'Active', value: installationStats.active, colorClass: 'bg-[#15803D]' },
    { label: 'Under Maintenance', value: installationStats.underMaintenance, colorClass: 'bg-[#DDA746]' },
    { label: 'Pending Inspection', value: installationStats.pendingInspection, colorClass: 'bg-[#0369A1]' },
    { label: 'Inactive', value: installationStats.inactive, colorClass: 'bg-[#667085]' },
  ];

  const rangeLabel = DATE_RANGE_OPTIONS.find((o) => o.value === dateRange)?.label || 'All Time';

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#001735] flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#DDA746]" />
            Operational Analytics
          </h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Date filter applies to tickets and leads created. Customer, installation, technician, and monthly revenue figures are current snapshots.
          </p>
        </div>
        <div className="inline-flex items-center p-1 rounded-xl bg-[#F5F6F8] border border-[#EAECF0] shrink-0">
          {DATE_RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDateRange(opt.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                dateRange === opt.value
                  ? 'bg-[#001735] text-white shadow-xs'
                  : 'text-[#667085] hover:text-[#001735]'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Top Cross-Module KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title={`Tickets (${rangeLabel})`}
          value={ticketStats.total}
          subtitle={`${ticketStats.active} active · ${ticketStats.closed} closed`}
          icon={<TicketIcon className="w-[18px] h-[18px]" />}
          accentColor="navy"
        />
        <KpiCard
          title="Installed Capacity"
          value={`${installationStats.totalCapacityKw} kW`}
          subtitle={`${installationStats.totalCustomers} customers · ${installationStats.totalInstallations} installations`}
          icon={<Zap className="w-[18px] h-[18px]" />}
          accentColor="gold"
        />
        <KpiCard
          title="Technician Load"
          value={`${techStats.activeWorkload} / ${techStats.maxCombinedCapacity || '—'}`}
          subtitle={`${techStats.available} available · ${techStats.onSite} on site`}
          icon={<Wrench className="w-[18px] h-[18px]" />}
          accentColor="info"
        />
        <KpiCard
          title={`Pipeline Value (${rangeLabel})`}
          value={formatCurrency(leadStats.estimatedPipelineInr)}
          subtitle={`Potential value · ${leadStats.qualified} qualified leads`}
          icon={<Target className="w-[18px] h-[18px]" />}
          accentColor="success"
        />
      </div>

      {/* Snapshot Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Technician Availability Snapshot */}
        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#001735]">Technician Availability</h3>
              <p className="text-xs text-[#667085]">Current snapshot across {techStats.total} registered technicians</p>
            </div>
            <Badge variant="neutral" size="sm">Snapshot</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6]">
              <div className="text-lg font-bold text-[#027A48]">{techStats.available}</div>
              <div className="text-[11px] text-[#027A48]">Available</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#EFF8FF] border border-[#BAE6FD]">
              <div className="text-lg font-bold text-[#0369A1]">{techStats.onSite}</div>
              <div className="text-[11px] text-[#0369A1]">On Site</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FFF8EB] border border-[#F2C66D]/70">
              <div className="text-lg font-bold text-[#9A6B16]">{techStats.busy}</div>
              <div className="text-[11px] text-[#9A6B16]">Busy</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F2F4F7] border border-[#EAECF0]">
              <div className="text-lg font-bold text-[#475467]">{techStats.offDuty}</div>
              <div className="text-[11px] text-[#475467]">Off Duty</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#667085] pt-2 border-t border-[#F0F2F5]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#98A2B3]" />
              Avg Resolution Time:{' '}
              <strong className="text-[#001735]">
                {techStats.avgResolutionHours != null ? `${techStats.avgResolutionHours} hrs` : '—'}
              </strong>
            </span>
            <span>
              Combined Capacity:{' '}
              <strong className="text-[#001735]">
                {techStats.activeWorkload} / {techStats.maxCombinedCapacity || '—'} jobs
              </strong>
            </span>
          </div>
        </Card>

        {/* Sales Revenue vs Pipeline Snapshot */}
        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#001735]">Recorded Monthly Revenue</h3>
              <p className="text-xs text-[#667085]">Actual salesperson records (separate from pipeline value)</p>
            </div>
            <Badge variant="neutral" size="sm">Snapshot</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-[#F5F6F8] border border-[#EAECF0]">
              <div className="text-sm font-bold text-[#001735] flex items-center justify-center gap-0.5 h-7">
                {formatCurrency(salesSnapshot.monthlyRevenueInr)}
              </div>
              <div className="text-[11px] text-[#667085]">Monthly Revenue</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F5F6F8] border border-[#EAECF0]">
              <div className="text-sm font-bold text-[#001735] flex items-center justify-center gap-0.5 h-7">
                {salesSnapshot.monthlyTargetInr > 0
                  ? formatCurrency(salesSnapshot.monthlyTargetInr)
                  : '—'}
              </div>
              <div className="text-[11px] text-[#667085]">Monthly Target</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6]">
              <div className="text-sm font-bold text-[#027A48] flex items-center justify-center h-7">
                {salesSnapshot.achievementPct != null ? `${salesSnapshot.achievementPct}%` : '—'}
              </div>
              <div className="text-[11px] text-[#027A48]">Target Achievement</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#667085] pt-2 border-t border-[#F0F2F5]">
            <span className="inline-flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-[#DDA746]" />
              Estimated Pipeline ({rangeLabel}):{' '}
              <strong className="text-[#001735]">
                {formatCurrency(leadStats.estimatedPipelineInr)}
              </strong>
            </span>
            <span>
              <strong className="text-[#001735]">{leadStats.qualified}</strong> qualified ·{' '}
              <strong className="text-[#001735]">{leadStats.followUp}</strong> follow-up ·{' '}
              <strong className="text-[#001735]">{leadStats.rejected}</strong> rejected
            </span>
          </div>
        </Card>
      </div>

      {/* Distributions & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DistributionBars
          title="Ticket Status Distribution"
          subtitle={`Six-status lifecycle (${rangeLabel})`}
          items={ticketStatusBars}
          emptyMessage="No tickets created in this date range."
        />

        <DistributionBars
          title="Ticket Category Distribution"
          subtitle={`Reported service issues by category (${rangeLabel})`}
          items={ticketCategoryItems}
          emptyMessage="No tickets created in this date range."
        />

        <DistributionBars
          title="Lead Status Distribution"
          subtitle={`Enquiries by stage (${rangeLabel})`}
          items={leadStatusBars}
          emptyMessage="No leads created in this date range."
        />

        <DistributionBars
          title="Installation Status Distribution"
          subtitle="Current snapshot across all customer installations"
          items={installationStatusBars}
          emptyMessage="No installations registered."
        />
      </div>

      {/* Technician Workload Comparison */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#001735]">Technician Workload Comparison</h3>
            <p className="text-xs text-[#667085] mt-0.5">
              Current active jobs vs. maximum capacity (closed and resolved tickets excluded)
            </p>
          </div>
          <span className="text-xs font-semibold text-[#001735] bg-[#F5F6F8] border border-[#EAECF0] px-2.5 py-0.5 rounded-full whitespace-nowrap inline-flex items-center gap-1">
            <Users className="w-3 h-3" /> {technicians.length}
          </span>
        </div>

        {technicians.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#667085] border border-dashed border-[#EAECF0] rounded-xl bg-[#F5F6F8]">
            No technicians registered.
          </div>
        ) : (
          <div className="space-y-3">
            {technicians.map((tech) => {
              const active = tech.activeTicketsCount || 0;
              const max = tech.maxCapacity && tech.maxCapacity > 0 ? tech.maxCapacity : null;
              const pct = max ? Math.min(Math.round((active / max) * 100), 100) : 0;
              return (
                <div key={tech.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#172033] font-medium truncate">
                      {tech.name}
                      {tech.specialization ? (
                        <span className="text-[#667085] font-normal"> · {tech.specialization}</span>
                      ) : null}
                    </span>
                    <span className="text-[#667085] whitespace-nowrap">
                      <strong className="text-[#001735]">{active}</strong> / {max ?? '—'} jobs
                      {max ? ` (${pct}%)` : ''}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F2F4F7] overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        max && active >= max
                          ? 'bg-[#B91C1C]'
                          : max && active / max >= 0.7
                          ? 'bg-[#DDA746]'
                          : 'bg-[#001735]'
                      )}
                      style={{ width: active > 0 ? `${Math.max(pct, 4)}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
