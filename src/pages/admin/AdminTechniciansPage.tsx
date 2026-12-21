import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { KpiCard } from '../../components/ui/KpiCard';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  UserPlus,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  Phone,
  Mail,
  MapPin,
  Wrench,
  RotateCcw,
  FileText,
  X,
  ExternalLink,
  Briefcase,
  AlertCircle,
  Eye,
  Check,
  Star,
  Calendar,
} from 'lucide-react';
import { useTickets } from '../../context/useTickets';
import { useReports } from '../../context/useReports';
import { formatDate } from '../../utils/formatters';
import type {
  TechnicianSummary,
  TechnicianAvailability,
  TicketCategory,
  DailyWorkReportStatus,
  ReportStatus,
} from '../../types';
import { cn } from '../../utils/cn';

const AVAILABILITY_LABELS: Record<TechnicianAvailability, string> = {
  available: 'Available',
  on_site: 'On Site',
  busy: 'Busy',
  unavailable: 'Off Duty',
};

const AVAILABILITY_OPTIONS: TechnicianAvailability[] = [
  'available',
  'on_site',
  'busy',
  'unavailable',
];

function getAvailabilityLabel(status: TechnicianAvailability): string {
  return AVAILABILITY_LABELS[status] || status;
}

function formatWorkOutcomeLabel(outcome: DailyWorkReportStatus): string {
  switch (outcome) {
    case 'COMPLETED':
      return 'Completed';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'FOLLOW_UP_REQUIRED':
      return 'Follow-up Required';
  }
}

function getReportStatusVariant(status: ReportStatus): 'success' | 'gold' | 'danger' | 'neutral' {
  switch (status) {
    case 'approved':
      return 'success';
    case 'submitted':
    case 'under_review':
      return 'gold';
    case 'changes_requested':
    case 'rejected':
      return 'danger';
    default:
      return 'neutral';
  }
}

const SERVICE_AREAS = [
  'Zone 1 (West & Industrial Belt)',
  'Zone 2 (North & Suburban)',
  'Zone 3 (Central & Commercial)',
  'Zone 4 (East Suburban)',
  'Zone 5 (South Hyderabad & Airport)',
];

const SKILL_OPTIONS: TicketCategory[] = [
  'Solar Panel',
  'Inverter',
  'Battery',
  'Monitoring System',
];

export const AdminTechniciansPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    technicians,
    tickets,
    addTechnician,
    updateTechnicianAvailability,
  } = useTickets();
  const { reports } = useReports();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | TechnicianAvailability>('all');
  const [serviceAreaFilter, setServiceAreaFilter] = useState<string>('all');
  const [specializationFilter, setSpecializationFilter] = useState<string>('all');

  // Drawer & Modal states
  const [selectedTechnician, setSelectedTechnician] = useState<TechnicianSummary | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [warningTechData, setWarningTechData] = useState<{
    technician: TechnicianSummary;
    targetStatus: TechnicianAvailability;
  } | null>(null);

  // Success / Feedback notification banner
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info';
    message: string;
  } | null>(null);

  const showNotification = (type: 'success' | 'info', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4500);
  };

  // Add Technician Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formZone, setFormZone] = useState(SERVICE_AREAS[0]);
  const [formSkills, setFormSkills] = useState<TicketCategory[]>(['Solar Panel', 'Inverter']);
  const [formSpecialization, setFormSpecialization] = useState('');
  const [formMaxCapacity, setFormMaxCapacity] = useState('5');
  const [formStatus, setFormStatus] = useState<TechnicianAvailability>('available');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Distinct specializations available across technicians
  const specializationOptions = useMemo(() => {
    const set = new Set<string>();
    technicians.forEach((t) => {
      if (t.specialization) set.add(t.specialization);
    });
    return Array.from(set).sort();
  }, [technicians]);

  // 1. Calculate KPI summary cards from shared data
  const totalTechnicians = technicians.length;
  // Available: explicitly marked available (excludes on_site, busy, and unavailable)
  const availableTechnicians = technicians.filter((t) => t.status === 'available').length;
  // Busy: marked busy, on site, or currently handling active tickets (excludes unavailable)
  const busyTechnicians = technicians.filter(
    (t) =>
      t.status !== 'unavailable' &&
      (t.status === 'busy' || t.status === 'on_site' || t.activeTicketsCount > 0)
  ).length;

  // 2. Filter & Search logic
  const filteredTechnicians = useMemo(() => {
    return technicians.filter((tech) => {
      // Search by name, contact number, email, or specialization
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = tech.name.toLowerCase().includes(q);
        const matchesPhone = tech.phone.toLowerCase().includes(q);
        const matchesEmail = tech.email ? tech.email.toLowerCase().includes(q) : false;
        const matchesSpec = tech.specialization
          ? tech.specialization.toLowerCase().includes(q)
          : false;
        if (!matchesName && !matchesPhone && !matchesEmail && !matchesSpec) {
          return false;
        }
      }

      // Filter by availability
      if (availabilityFilter !== 'all' && tech.status !== availabilityFilter) {
        return false;
      }

      // Filter by service area
      if (serviceAreaFilter !== 'all' && tech.zone !== serviceAreaFilter) {
        return false;
      }

      // Filter by specialization
      if (
        specializationFilter !== 'all' &&
        (tech.specialization || '') !== specializationFilter
      ) {
        return false;
      }

      return true;
    });
  }, [technicians, searchQuery, availabilityFilter, serviceAreaFilter, specializationFilter]);

  const hasActiveFilters =
    searchQuery !== '' ||
    availabilityFilter !== 'all' ||
    serviceAreaFilter !== 'all' ||
    specializationFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setAvailabilityFilter('all');
    setServiceAreaFilter('all');
    setSpecializationFilter('all');
  };

  // Keep selectedTechnician synchronized with live technicians list
  const activeSelectedTechnician = useMemo(() => {
    if (!selectedTechnician) return null;
    return technicians.find((t) => t.id === selectedTechnician.id) || selectedTechnician;
  }, [technicians, selectedTechnician]);

  // Tickets assigned to currently selected technician
  const technicianTickets = useMemo(() => {
    if (!activeSelectedTechnician) return [];
    return tickets
      .filter((t) => t.assignedTechnician === activeSelectedTechnician.name)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [tickets, activeSelectedTechnician]);

  // Live workload breakdown (closed tickets are never counted as active)
  const technicianWorkload = useMemo(() => {
    const assigned = technicianTickets.filter((t) => t.status === 'assigned').length;
    const inProgress = technicianTickets.filter((t) => t.status === 'in_progress').length;
    const awaitingReview = technicianTickets.filter((t) => t.status === 'awaiting_review').length;
    const completed = technicianTickets.filter(
      (t) => t.status === 'resolved' || t.status === 'closed'
    ).length;
    return { assigned, inProgress, awaitingReview, completed };
  }, [technicianTickets]);

  // Live reports submitted by currently selected technician
  const technicianReports = useMemo(() => {
    if (!activeSelectedTechnician) return [];
    return reports
      .filter(
        (r) =>
          r.submittedBy === activeSelectedTechnician.name ||
          r.employeeName === activeSelectedTechnician.name
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [reports, activeSelectedTechnician]);

  // Handle Availability Change Request
  const handleRequestAvailabilityChange = (
    tech: TechnicianSummary,
    newStatus: TechnicianAvailability
  ) => {
    if (tech.status === newStatus) return;

    // Check if technician has active assignments and is being marked unavailable
    if (newStatus === 'unavailable' && tech.activeTicketsCount > 0) {
      setWarningTechData({
        technician: tech,
        targetStatus: newStatus,
      });
      return;
    }

    // Direct update
    const result = updateTechnicianAvailability(tech.id, newStatus);
    if (result.success) {
      showNotification('success', result.message);
    }
  };

    // Confirm Unavailable Warning
  const handleConfirmUnavailable = () => {
    if (!warningTechData) return;
    const { technician, targetStatus } = warningTechData;
    const result = updateTechnicianAvailability(technician.id, targetStatus);
    if (result.success) {
      showNotification(
        'info',
        `Technician ${technician.name} is now marked ${getAvailabilityLabel(targetStatus)}. Existing ${technician.activeTicketsCount} active ticket assignments remain active.`
      );
    }
    setWarningTechData(null);
  };

  // Toggle skills checkbox
  const handleToggleSkill = (skill: TicketCategory) => {
    if (formSkills.includes(skill)) {
      if (formSkills.length > 1) {
        setFormSkills(formSkills.filter((s) => s !== skill));
      }
    } else {
      setFormSkills([...formSkills, skill]);
    }
  };

  // Validate and submit Add Technician
  const handleAddTechnicianSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!formName.trim()) {
      errors.name = 'Full name is required.';
    } else if (formName.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    const phoneRegex = /^[+]?[0-9\s-]{8,16}$/;
    if (!formPhone.trim()) {
      errors.phone = 'Contact number is required.';
    } else if (!phoneRegex.test(formPhone.trim())) {
      errors.phone = 'Please enter a valid contact number (e.g., +91 98765 43210).';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formEmail.trim() && !emailRegex.test(formEmail.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!formZone) {
      errors.zone = 'Please select a service area.';
    }

    if (formSkills.length === 0) {
      errors.skills = 'Select at least one supported equipment skill.';
    }

    const parsedCapacity = Number(formMaxCapacity);
    if (!Number.isFinite(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 20) {
      errors.maxCapacity = 'Max capacity must be between 1 and 20 jobs.';
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const result = addTechnician({
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim() || undefined,
      zone: formZone,
      skills: formSkills,
      specialization: formSpecialization.trim() || undefined,
      maxCapacity: parsedCapacity,
      status: formStatus,
      joinedAt: new Date().toISOString().split('T')[0],
    });

    if (!result.success) {
      setFormErrors({ form: result.message });
      return;
    }

    // Success
    showNotification('success', result.message);
    setIsAddModalOpen(false);
    // Reset form
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormZone(SERVICE_AREAS[0]);
    setFormSkills(['Solar Panel', 'Inverter']);
    setFormSpecialization('');
    setFormMaxCapacity('5');
    setFormStatus('available');
    setFormErrors({});
  };

  // Render availability badge
  const renderAvailabilityBadge = (status: TechnicianAvailability) => {
    switch (status) {
      case 'available':
        return (
          <Badge variant="success" size="sm" className="font-medium">
            Available
          </Badge>
        );
      case 'on_site':
        return (
          <Badge variant="info" size="sm" className="font-medium">
            On Site
          </Badge>
        );
      case 'busy':
        return (
          <Badge variant="gold" size="sm" className="font-medium">
            Busy
          </Badge>
        );
      case 'unavailable':
        return (
          <Badge variant="neutral" size="sm" className="font-medium">
            Off Duty
          </Badge>
        );
      default:
        return (
          <Badge variant="neutral" size="sm">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={cn(
            'p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all animate-fadeIn shadow-xs',
            feedback.type === 'success'
              ? 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]'
              : 'bg-[#EFF8FF] border-[#B2DDFF] text-[#175CD3]'
          )}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-75 transition-opacity"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <PageHeader
        title="Technicians"
        description="Manage technician availability and assigned work"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormErrors({});
              setIsAddModalOpen(true);
            }}
            icon={<UserPlus className="w-3.5 h-3.5" />}
          >
            Add Technician
          </Button>
        }
      />

      {/* 3 Top Summary Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Total Technicians"
          value={totalTechnicians}
          subtitle="Technicians on record"
          icon={<Users className="w-4 h-4 text-[#001735]" />}
          accentColor="navy"
        />
        <KpiCard
          title="Available"
          value={availableTechnicians}
          subtitle="Ready for new jobs"
          icon={<CheckCircle2 className="w-4 h-4 text-[#027A48]" />}
          accentColor="success"
        />
        <KpiCard
          title="Busy"
          value={busyTechnicians}
          subtitle="Handling active assignments"
          icon={<Clock className="w-4 h-4 text-[#B54708]" />}
          accentColor="warning"
        />
      </div>

      {/* Search and Filter Panel */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, or email..."
                aria-label="Search technicians"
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

            {/* Availability Filter */}
            <div className="w-full sm:w-40">
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | TechnicianAvailability)}
                aria-label="Filter by availability"
                className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
              >
                <option value="all">All Availability</option>
                <option value="available">Available</option>
                <option value="on_site">On Site</option>
                <option value="busy">Busy</option>
                <option value="unavailable">Off Duty</option>
              </select>
            </div>

            {/* Specialization Filter */}
            {specializationOptions.length > 0 && (
              <div className="w-full sm:w-48">
                <select
                  value={specializationFilter}
                  onChange={(e) => setSpecializationFilter(e.target.value)}
                  aria-label="Filter by specialization"
                  className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
                >
                  <option value="all">All Specializations</option>
                  {specializationOptions.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Service Area Filter */}
            <div className="w-full sm:w-52">
              <select
                value={serviceAreaFilter}
                onChange={(e) => setServiceAreaFilter(e.target.value)}
                aria-label="Filter by service area"
                className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
              >
                <option value="all">All Service Areas</option>
                {SERVICE_AREAS.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reset Filters & Results Count */}
          <div className="flex items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#F0F2F5] shrink-0">
            <span className="text-xs text-[#667085] whitespace-nowrap">
              Showing <strong className="text-[#001735]">{filteredTechnicians.length}</strong> of{' '}
              {technicians.length} technicians
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C48E28] hover:text-[#001735] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Technician Table */}
      <Card>
        {filteredTechnicians.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Technicians Found"
              description={
                hasActiveFilters
                  ? 'No technicians match your search or filter criteria. Try adjusting filters or clearing search.'
                  : 'No technician records exist in the system.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Reset All Filters
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsAddModalOpen(true)}
                    icon={<UserPlus className="w-3.5 h-3.5" />}
                  >
                    Add First Technician
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile / Small Tablet Card List */}
            <div className="md:hidden divide-y divide-[#F0F2F5]">
              {filteredTechnicians.map((tech) => {
                const initials = tech.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <div
                    key={tech.id}
                    onClick={() => setSelectedTechnician(tech)}
                    className="p-4 space-y-3 hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#001735] text-[#F2C66D] font-bold text-xs flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#001735] truncate">
                            {tech.name}
                          </div>
                          <div className="text-[11px] text-[#667085] truncate">
                            {tech.employeeId || tech.id}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0">{renderAvailabilityBadge(tech.status)}</div>
                    </div>

                    <div className="space-y-1 text-xs text-[#475467]">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                        <span>{tech.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <Wrench className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                        <span className="truncate">
                          {tech.specialization || (tech.skills?.length ? tech.skills.join(', ') : '—')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#DDA746] shrink-0" />
                        <span className="truncate">{tech.zone}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#667085] pt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3 h-3 text-[#DDA746]" />
                          {tech.rating != null ? tech.rating.toFixed(1) : '—'}
                        </span>
                        <span>
                          Avg: {tech.avgResolutionHours != null ? `${tech.avgResolutionHours}h` : '—'}
                        </span>
                        {tech.joinedAt && <span>Joined {formatDate(tech.joinedAt)}</span>}
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={cn(
                          'px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1',
                          tech.activeTicketsCount > 0
                            ? 'bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/70'
                            : 'bg-[#F2F4F7] text-[#667085]'
                        )}
                      >
                        <Briefcase className="w-3 h-3" />
                        {tech.activeTicketsCount} / {tech.maxCapacity ?? '—'} jobs
                      </span>

                      <div className="flex items-center gap-2">
                        <select
                          value={tech.status}
                          onChange={(e) =>
                            handleRequestAvailabilityChange(
                              tech,
                              e.target.value as TechnicianAvailability
                            )
                          }
                          aria-label={`Change availability for ${tech.name}`}
                          className="h-8 text-[11px] px-2 border border-[#EAECF0] rounded-lg bg-white text-[#001735] focus:outline-none focus:ring-1 focus:ring-[#DDA746] cursor-pointer"
                        >
                          {AVAILABILITY_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {getAvailabilityLabel(opt)}
                            </option>
                          ))}
                        </select>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedTechnician(tech)}
                          className="h-8 px-2.5 text-xs"
                        >
                          View
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAECF0] bg-[#F8F9FB] text-xs font-semibold text-[#667085]">
                    <th className="py-3.5 px-4">Technician</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Specialization</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Workload</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Rating / Avg</th>
                    <th className="py-3.5 px-3">Availability</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5] text-[13px] text-[#001735]">
                  {filteredTechnicians.map((tech) => {
                    const initials = tech.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2);

                    return (
                      <tr
                        key={tech.id}
                        className="hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer group"
                        onClick={() => setSelectedTechnician(tech)}
                      >
                        {/* Technician Info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#001735] text-[#F2C66D] font-bold text-xs flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#001735] group-hover:text-[#C48E28] transition-colors truncate">
                                {tech.name}
                              </div>
                              <div className="text-[11px] text-[#667085] truncate">
                                {tech.employeeId || tech.id}
                                {tech.joinedAt ? ` · Joined ${formatDate(tech.joinedAt)}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5 text-xs text-[#475467]">
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              <Phone className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                              <span>{tech.phone}</span>
                            </div>
                            {tech.email && (
                              <div className="flex items-center gap-1.5 text-[11px] text-[#667085] truncate max-w-[180px]">
                                <Mail className="w-3 h-3 text-[#98A2B3] shrink-0" />
                                <span className="truncate">{tech.email}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Specialization & Zone */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <div
                              className="text-xs font-medium text-[#172033] truncate max-w-[180px]"
                              title={tech.specialization || (tech.skills || []).join(', ')}
                            >
                              {tech.specialization || (tech.skills?.length ? tech.skills.join(', ') : '—')}
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-[#667085] truncate max-w-[180px]">
                              <MapPin className="w-3 h-3 text-[#DDA746] shrink-0" />
                              <span className="truncate" title={tech.zone}>
                                {tech.zone}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Active Jobs / Max Capacity */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1',
                              tech.activeTicketsCount > 0
                                ? 'bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/70'
                                : 'bg-[#F2F4F7] text-[#667085]'
                            )}
                          >
                            <Briefcase className="w-3 h-3" />
                            {tech.activeTicketsCount} / {tech.maxCapacity ?? '—'}
                          </span>
                        </td>

                        {/* Rating & Avg Resolution Time */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-xs text-[#172033] flex items-center gap-1 font-medium">
                            <Star className="w-3.5 h-3.5 text-[#DDA746] shrink-0" />
                            {tech.rating != null ? tech.rating.toFixed(1) : '—'}
                          </div>
                          <div className="text-[11px] text-[#667085]">
                            Avg: {tech.avgResolutionHours != null ? `${tech.avgResolutionHours}h` : '—'}
                          </div>
                        </td>

                        {/* Availability Badge */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderAvailabilityBadge(tech.status)}
                        </td>

                        {/* Actions */}
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-2">
                            <select
                              value={tech.status}
                              onChange={(e) =>
                                handleRequestAvailabilityChange(
                                  tech,
                                  e.target.value as TechnicianAvailability
                                )
                              }
                              aria-label={`Change availability for ${tech.name}`}
                              className="h-8 text-[11px] px-2 border border-[#EAECF0] rounded-lg bg-white text-[#001735] focus:outline-none focus:ring-1 focus:ring-[#DDA746] cursor-pointer"
                            >
                              {AVAILABILITY_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {getAvailabilityLabel(opt)}
                                </option>
                              ))}
                            </select>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedTechnician(tech)}
                              className="h-8 px-2.5 text-xs"
                              icon={<Eye className="w-3.5 h-3.5" />}
                            >
                              View
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {/* Technician Details Drawer / Modal */}
      {activeSelectedTechnician && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end transition-opacity animate-fadeIn"
          onClick={() => setSelectedTechnician(null)}
        >
          <div
            className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-slideInRight"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#E4E7EC] bg-[#001735] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#001126] border border-[#F2C66D]/30 text-[#F2C66D] font-bold text-sm flex items-center justify-center">
                  {activeSelectedTechnician.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-white">
                      {activeSelectedTechnician.name}
                    </h3>
                    <Badge variant="gold" size="sm">
                      {activeSelectedTechnician.id}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#98A2B3] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-[#DDA746]" /> {activeSelectedTechnician.zone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTechnician(null)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-white hover:bg-white/10 transition-colors"
                title="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Profile & Contact Details */}
              <div className="bg-[#F7F8FA] rounded-xl p-4 border border-[#E4E7EC] space-y-3">
                <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider">
                  Contact & Profile
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#667085] text-[11px] block">Contact Number</span>
                    <a
                      href={`tel:${activeSelectedTechnician.phone}`}
                      className="font-medium text-[#001735] hover:text-[#DDA746] flex items-center gap-1 mt-0.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {activeSelectedTechnician.phone}
                    </a>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Email Address</span>
                    <a
                      href={`mailto:${activeSelectedTechnician.email || 'tech@spsolar.in'}`}
                      className="font-medium text-[#001735] hover:text-[#DDA746] flex items-center gap-1 mt-0.5 truncate"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {activeSelectedTechnician.email || `${activeSelectedTechnician.name.toLowerCase().replace(/\s+/g, '.')}@spsolar.in`}
                    </a>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Specialization</span>
                    <span className="font-medium text-[#001735] mt-0.5 block">
                      {activeSelectedTechnician.specialization || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Joined Date</span>
                    <span className="font-medium text-[#001735] flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {activeSelectedTechnician.joinedAt
                        ? formatDate(activeSelectedTechnician.joinedAt)
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Rating</span>
                    <span className="font-medium text-[#001735] flex items-center gap-1 mt-0.5">
                      <Star className="w-3.5 h-3.5 text-[#DDA746]" />
                      {activeSelectedTechnician.rating != null
                        ? `${activeSelectedTechnician.rating.toFixed(1)} / 5.0`
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Avg Resolution Time</span>
                    <span className="font-medium text-[#001735] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {activeSelectedTechnician.avgResolutionHours != null
                        ? `${activeSelectedTechnician.avgResolutionHours} hours`
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E4E7EC]">
                  <span className="text-[#667085] text-[11px] block mb-1.5">
                    Supported Equipment & Category Skills
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeSelectedTechnician.skills || ['Solar Panel', 'Inverter']).map((skill) => (
                      <span
                        key={skill}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white border border-[#E4E7EC] text-[#344054] flex items-center gap-1"
                      >
                        <Wrench className="w-3 h-3 text-[#DDA746]" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Availability & Workload Status */}
              <div className="bg-white rounded-xl p-4 border border-[#E4E7EC] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider">
                    Availability & Workload
                  </div>
                  <div>{renderAvailabilityBadge(activeSelectedTechnician.status)}</div>
                </div>

                <div className="flex items-center justify-between text-xs text-[#667085]">
                  <span>
                    Active load:{' '}
                    <strong className="text-[#001735]">
                      {activeSelectedTechnician.activeTicketsCount} /{' '}
                      {activeSelectedTechnician.maxCapacity ?? '—'}
                    </strong>{' '}
                    jobs
                  </span>
                  <span>
                    Historical resolved:{' '}
                    <strong className="text-[#001735]">
                      {activeSelectedTechnician.completedTicketsCount || 0}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div className="p-2.5 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC]">
                    <div className="text-lg font-bold text-[#001735]">
                      {technicianWorkload.assigned}
                    </div>
                    <div className="text-[10px] text-[#667085] mt-0.5">Assigned</div>
                  </div>
                  <div className="p-2.5 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC]">
                    <div className="text-lg font-bold text-[#B54708]">
                      {technicianWorkload.inProgress}
                    </div>
                    <div className="text-[10px] text-[#667085] mt-0.5">In Progress</div>
                  </div>
                  <div className="p-2.5 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC]">
                    <div className="text-lg font-bold text-[#175CD3]">
                      {technicianWorkload.awaitingReview}
                    </div>
                    <div className="text-[10px] text-[#667085] mt-0.5">Awaiting Review</div>
                  </div>
                  <div className="p-2.5 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC]">
                    <div className="text-lg font-bold text-[#027A48]">
                      {technicianWorkload.completed}
                    </div>
                    <div className="text-[10px] text-[#667085] mt-0.5">Completed</div>
                  </div>
                </div>

                {/* Availability Action Buttons */}
                <div className="pt-2">
                  <span className="text-xs font-medium text-[#344054] block mb-2">
                    Update Availability Status:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestAvailabilityChange(activeSelectedTechnician, 'available')
                      }
                      className={cn(
                        'py-2 px-2.5 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1 transition-all cursor-pointer',
                        activeSelectedTechnician.status === 'available'
                          ? 'bg-[#ECFDF3] border-[#027A48] text-[#027A48] shadow-xs'
                          : 'border-[#E4E7EC] text-[#475467] hover:border-[#027A48]/50 hover:bg-[#F9FAFB]'
                      )}
                    >
                      <Check className="w-3.5 h-3.5" /> Available
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleRequestAvailabilityChange(activeSelectedTechnician, 'on_site')
                      }
                      className={cn(
                        'py-2 px-2.5 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1 transition-all cursor-pointer',
                        activeSelectedTechnician.status === 'on_site'
                          ? 'bg-[#EFF8FF] border-[#175CD3] text-[#175CD3] shadow-xs'
                          : 'border-[#E4E7EC] text-[#475467] hover:border-[#175CD3]/50 hover:bg-[#F9FAFB]'
                      )}
                    >
                      <MapPin className="w-3.5 h-3.5" /> On Site
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleRequestAvailabilityChange(activeSelectedTechnician, 'busy')
                      }
                      className={cn(
                        'py-2 px-2.5 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1 transition-all cursor-pointer',
                        activeSelectedTechnician.status === 'busy'
                          ? 'bg-[#FFFAEB] border-[#DDA746] text-[#B54708] shadow-xs'
                          : 'border-[#E4E7EC] text-[#475467] hover:border-[#DDA746]/50 hover:bg-[#F9FAFB]'
                      )}
                    >
                      <Clock className="w-3.5 h-3.5" /> Busy
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleRequestAvailabilityChange(activeSelectedTechnician, 'unavailable')
                      }
                      className={cn(
                        'py-2 px-2.5 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1 transition-all cursor-pointer',
                        activeSelectedTechnician.status === 'unavailable'
                          ? 'bg-[#F2F4F7] border-[#667085] text-[#344054] shadow-xs'
                          : 'border-[#E4E7EC] text-[#475467] hover:border-[#667085]/50 hover:bg-[#F9FAFB]'
                      )}
                    >
                      <X className="w-3.5 h-3.5" /> Off Duty
                    </button>
                  </div>
                </div>
              </div>

              {/* Assigned Tickets Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-[#DDA746]" />
                    Assigned Tickets ({technicianTickets.length})
                  </div>
                  <span className="text-[11px] text-[#667085]">
                    {activeSelectedTechnician.activeTicketsCount} active
                  </span>
                </div>

                {technicianTickets.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-[#E4E7EC] text-center text-xs text-[#667085]">
                    No active or historical tickets currently assigned to {activeSelectedTechnician.name}.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {technicianTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="p-3.5 rounded-xl border border-[#E4E7EC] bg-white hover:border-[#DDA746] transition-all text-xs space-y-2 shadow-2xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#001735]">{ticket.ticketNumber}</span>
                            <Badge
                              variant={
                                ticket.priority === 'urgent'
                                  ? 'danger'
                                  : ticket.priority === 'high'
                                  ? 'gold'
                                  : 'neutral'
                              }
                              size="sm"
                            >
                              {ticket.priority}
                            </Badge>
                          </div>
                          <Badge
                            variant={
                              ticket.status === 'resolved'
                                ? 'success'
                                : ticket.status === 'in_progress'
                                ? 'gold'
                                : ticket.status === 'awaiting_review'
                                ? 'info'
                                : 'neutral'
                            }
                            size="sm"
                          >
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                        </div>

                        <div>
                          <div className="font-semibold text-[#172033]">
                            {ticket.issue || ticket.title}
                          </div>
                          <div className="text-[11px] text-[#667085] flex items-center gap-2 mt-0.5">
                            <span>Customer: {ticket.customerName}</span>
                            <span>•</span>
                            <span>{ticket.category}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-[#F2F4F7]">
                          <span className="text-[10px] text-[#98A2B3]">
                            {ticket.address.split(',')[0]} · {formatDate(ticket.updatedAt)}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              navigate(`/admin/tickets?ticket=${encodeURIComponent(ticket.ticketNumber)}`)
                            }
                            className="text-[11px] py-1 px-2 h-auto text-[#001735]"
                            icon={<ExternalLink className="w-3 h-3" />}
                          >
                            Open Ticket
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Field Reports */}
              <div className="space-y-3 pt-2">
                <div className="text-xs font-semibold text-[#001735] uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-[#DDA746]" />
                  Recent Daily Reports ({technicianReports.length})
                </div>

                {technicianReports.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-[#E4E7EC] text-center text-xs text-[#667085]">
                    No field reports submitted this week by {activeSelectedTechnician.name}.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {technicianReports.map((report) => (
                      <div
                        key={report.id}
                        className="p-3 rounded-lg border border-[#E4E7EC] bg-white text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#001735]">{report.reportCode}</span>
                          <div className="flex items-center gap-1.5">
                            {report.workOutcomeStatus && (
                              <Badge
                                variant={
                                  report.workOutcomeStatus === 'COMPLETED'
                                    ? 'success'
                                    : report.workOutcomeStatus === 'IN_PROGRESS'
                                    ? 'info'
                                    : 'gold'
                                }
                                size="sm"
                              >
                                {formatWorkOutcomeLabel(report.workOutcomeStatus)}
                              </Badge>
                            )}
                            <Badge variant={getReportStatusVariant(report.status)} size="sm">
                              {report.status.replace(/_/g, ' ')}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-[#344054] font-medium">{report.title}</div>
                        <div className="text-[11px] text-[#667085] flex items-center justify-between">
                          <span>
                            {report.totalJobsCompleted != null
                              ? `${report.totalJobsCompleted} jobs`
                              : report.type.replace(/_/g, ' ')}
                            {report.hoursSpent != null ? ` · ${report.hoursSpent}h` : ''}
                          </span>
                          <span>{formatDate(report.date)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#E4E7EC] bg-[#F7F8FA] flex items-center justify-between shrink-0">
              <span className="text-xs text-[#667085]">
                Availability:{' '}
                <strong className="text-[#172033]">
                  {getAvailabilityLabel(activeSelectedTechnician.status)}
                </strong>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedTechnician(null)}
              >
                Close Drawer
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Technician Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setFormErrors({});
        }}
        title="Add New Field Technician"
        description="Register a new field technician for service dispatch and ticket management."
        maxWidth="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsAddModalOpen(false);
                setFormErrors({});
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleAddTechnicianSubmit}
              icon={<UserPlus className="w-3.5 h-3.5" />}
            >
              Register Technician
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddTechnicianSubmit} className="space-y-4 text-xs">
          {formErrors.form && (
            <div className="p-3 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formErrors.form}</span>
            </div>
          )}

          {/* Full Name */}
          <Input
            label="Full Name"
            value={formName}
            onChange={(e) => {
              setFormName(e.target.value);
              if (formErrors.name) setFormErrors({ ...formErrors, name: '' });
            }}
            placeholder="e.g. Ramesh Chandra"
            error={formErrors.name}
            required
          />

          {/* Contact Number & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Number"
              value={formPhone}
              onChange={(e) => {
                setFormPhone(e.target.value);
                if (formErrors.phone) setFormErrors({ ...formErrors, phone: '' });
              }}
              placeholder="+91 98765 43210"
              error={formErrors.phone}
              required
            />

            <Input
              label="Email Address"
              type="email"
              value={formEmail}
              onChange={(e) => {
                setFormEmail(e.target.value);
                if (formErrors.email) setFormErrors({ ...formErrors, email: '' });
              }}
              placeholder="ramesh.c@spsolar.in"
              error={formErrors.email}
            />
          </div>

          {/* Service Area */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">
              Primary Service Area <span className="text-red-500">*</span>
            </label>
            <select
              value={formZone}
              onChange={(e) => setFormZone(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-lg text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#DDA746] focus:border-transparent transition-all"
            >
              {SERVICE_AREAS.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
            {formErrors.zone && (
              <p className="text-[11px] text-red-600 mt-1">{formErrors.zone}</p>
            )}
          </div>

          {/* Supported Equipment / Skills */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">
              Supported Equipment & Skills <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {SKILL_OPTIONS.map((skill) => {
                const isChecked = formSkills.includes(skill);
                return (
                  <label
                    key={skill}
                    className={cn(
                      'p-2.5 rounded-lg border flex items-center gap-2 cursor-pointer transition-all select-none',
                      isChecked
                        ? 'border-[#DDA746] bg-[#DDA746]/10 text-[#001735] font-semibold'
                        : 'border-[#E4E7EC] text-[#475467] hover:bg-[#F9FAFB]'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleSkill(skill)}
                      className="rounded text-[#DDA746] focus:ring-[#DDA746] w-3.5 h-3.5"
                    />
                    <span className="text-xs">{skill}</span>
                  </label>
                );
              })}
            </div>
            {formErrors.skills && (
              <p className="text-[11px] text-red-600 mt-1">{formErrors.skills}</p>
            )}
          </div>

          {/* Specialization & Max Capacity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Specialization"
              value={formSpecialization}
              onChange={(e) => setFormSpecialization(e.target.value)}
              placeholder="e.g. Inverter Diagnostics"
            />
            <Input
              label="Max Job Capacity"
              type="number"
              value={formMaxCapacity}
              onChange={(e) => {
                setFormMaxCapacity(e.target.value);
                if (formErrors.maxCapacity) setFormErrors({ ...formErrors, maxCapacity: '' });
              }}
              placeholder="5"
              error={formErrors.maxCapacity}
            />
          </div>

          {/* Initial Availability */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">
              Initial Availability Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AVAILABILITY_OPTIONS.map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setFormStatus(st)}
                  className={cn(
                    'py-2 px-2.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer',
                    formStatus === st
                      ? 'border-[#001735] bg-[#001735] text-white shadow-xs'
                      : 'border-[#E4E7EC] bg-white text-[#475467] hover:bg-[#F9FAFB]'
                  )}
                >
                  {getAvailabilityLabel(st)}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      {/* Unavailable Confirmation Warning Modal */}
      <Modal
        isOpen={!!warningTechData}
        onClose={() => setWarningTechData(null)}
        title="Technician Has Active Workload"
        description="Review assigned workload before updating availability status."
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setWarningTechData(null)}>
              Keep Current Status
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmUnavailable}
              className="bg-[#B54708] hover:bg-[#93370D] text-white"
            >
              Confirm & Mark Off Duty
            </Button>
          </div>
        }
      >
        {warningTechData && (
          <div className="space-y-3 text-xs text-[#344054]">
            <div className="p-3.5 rounded-xl bg-[#FFFAEB] border border-[#FEDF89] text-[#B54708] flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 text-[#B54708]" />
              <div>
                <p className="font-bold text-xs">Active Assignments Warning</p>
                <p className="text-[11px] mt-0.5 leading-relaxed">
                  <strong>{warningTechData.technician.name}</strong> currently has{' '}
                  <strong>{warningTechData.technician.activeTicketsCount}</strong> active ticket{' '}
                  {warningTechData.technician.activeTicketsCount === 1 ? 'assignment' : 'assignments'}.
                </p>
              </div>
            </div>

            <p className="leading-relaxed">
              Marking this technician as <strong>Off Duty</strong> will preserve their active ticket
              assignments, while indicating to the dispatch team that they are not eligible for new job allocations.
            </p>
            <p className="text-[11px] text-[#667085]">
              Existing tickets will not be cancelled or reassigned automatically.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
