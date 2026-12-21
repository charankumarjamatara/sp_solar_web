import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { KpiCard } from '../../components/ui/KpiCard';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { DemoLoginDetailsCard } from '../../components/admin/DemoLoginDetailsCard';
import {
  Users,
  Wrench,
  Briefcase,
  UserPlus,
  Search,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  Edit2,
  Eye,
  Shield,
  Zap,
  Check,
  Calendar,
  Layers,
  PowerOff,
  UserCheck,
  Star,
  ExternalLink,
  FileText,
  Target,
  Clock,
} from 'lucide-react';
import { useTeam } from '../../context/useTeam';
import { useTickets } from '../../context/useTickets';
import { useLeads } from '../../context/useLeads';
import { useReports } from '../../context/useReports';
import { formatDate, formatCurrency } from '../../utils/formatters';
import type {
  TeamMember,
  EmployeeRole,
  EmployeeStatus,
  TicketCategory,
  TechnicianAvailability,
  SalespersonAccountStatus,
} from '../../types';
import { cn } from '../../utils/cn';

const AVAILABILITY_LABELS: Record<TechnicianAvailability, string> = {
  available: 'Available',
  on_site: 'On Site',
  busy: 'Busy',
  unavailable: 'Off Duty',
};

const ACCOUNT_STATUS_LABELS: Record<SalespersonAccountStatus, string> = {
  active: 'Active',
  on_leave: 'On Leave',
  inactive: 'Inactive',
};

function getAvailabilityLabel(status?: TechnicianAvailability): string {
  return status ? AVAILABILITY_LABELS[status] || status : 'Available';
}

function getAccountStatusLabel(status?: SalespersonAccountStatus): string {
  return status ? ACCOUNT_STATUS_LABELS[status] || status : 'Active';
}

function calcTargetAchievement(revenue?: number, target?: number): number | null {
  if (target == null || target <= 0) return null;
  return Math.round(((revenue ?? 0) / target) * 100);
}

const SERVICE_AREAS = [
  'Zone 1 (West & Industrial Belt)',
  'Zone 2 (North & Suburban)',
  'Zone 3 (Central & Commercial)',
  'Zone 4 (East Suburban)',
  'Zone 5 (South Hyderabad & Airport)',
];

const SALES_REGIONS = [
  'Central & West Commercial District',
  'North & East Institutional Hub',
  'South & Industrial Corridor',
  'Suburban Residential & Micro-commercial Belt',
  'Greater Metro & Regional Expansion Zone',
];

const SKILL_OPTIONS: TicketCategory[] = [
  'Solar Panel',
  'Inverter',
  'Battery',
  'Monitoring System',
];

export const AdminTeamPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    teamMembers,
    totalMembersCount,
    techniciansCount,
    salespeopleCount,
    addTeamMember,
    updateTeamMember,
    setMemberStatus,
  } = useTeam();
  const { tickets } = useTickets();
  const { leads } = useLeads();
  const { reports } = useReports();

  // Search, Filters, and Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | EmployeeRole>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name_asc' | 'newest' | 'oldest'>('name_asc');

  // Modals & Drawers state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [confirmStatusMember, setConfirmStatusMember] = useState<TeamMember | null>(null);

  const selectedMember = useMemo(
    () => (selectedMemberId ? teamMembers.find((m) => m.id === selectedMemberId) || null : null),
    [teamMembers, selectedMemberId]
  );

  const activeEmployeesCount = teamMembers.filter((m) => m.status === 'active').length;

  // Success / Feedback notification
  const [notification, setNotification] = useState<{
    type: 'success' | 'info' | 'warning';
    message: string;
  } | null>(null);

  const showNotification = (type: 'success' | 'info' | 'warning', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 5500);
  };

  // Add Member Form state
  const [addName, setAddName] = useState('');
  const [addRole, setAddRole] = useState<EmployeeRole>('technician');
  const [addPhone, setAddPhone] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addLocation, setAddLocation] = useState(SERVICE_AREAS[0]);
  const [addSkills, setAddSkills] = useState<TicketCategory[]>(['Solar Panel', 'Inverter']);
  const [addStatus, setAddStatus] = useState<EmployeeStatus>('active');
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});

  // Edit Member Form state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editSkills, setEditSkills] = useState<TicketCategory[]>([]);
  const [editSpecialization, setEditSpecialization] = useState('');
  const [editAvailability, setEditAvailability] = useState<TechnicianAvailability>('available');
  const [editMaxCapacity, setEditMaxCapacity] = useState('5');
  const [editAccountStatus, setEditAccountStatus] = useState<SalespersonAccountStatus>('active');
  const [editMonthlyRevenue, setEditMonthlyRevenue] = useState('0');
  const [editMonthlyTarget, setEditMonthlyTarget] = useState('0');
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  // Live salesperson lead breakdowns keyed by salesperson name
  const salespersonLeadStats = useMemo(() => {
    const map = new Map<
      string,
      { total: number; active: number; followUp: number; qualified: number; rejected: number; won: number }
    >();
    teamMembers
      .filter((m) => m.role === 'salesperson')
      .forEach((sp) => {
        const spLeads = leads.filter(
          (l) =>
            (l.salespersonId && l.salespersonId === sp.id) ||
            l.assignedSalesperson === sp.name
        );
        map.set(sp.id, {
          total: spLeads.length,
          active: spLeads.filter(
            (l) => l.status !== 'won' && l.status !== 'lost' && l.status !== 'rejected'
          ).length,
          followUp: spLeads.filter((l) => l.status === 'follow_up').length,
          qualified: spLeads.filter((l) => l.status === 'qualified').length,
          rejected: spLeads.filter((l) => l.status === 'rejected').length,
          won: spLeads.filter((l) => l.status === 'won').length,
        });
      });
    return map;
  }, [teamMembers, leads]);

  // Selected member related tickets, reports, and leads
  const selectedMemberTickets = useMemo(() => {
    if (!selectedMember || selectedMember.role !== 'technician') return [];
    return tickets
      .filter((t) => t.assignedTechnician === selectedMember.name)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [selectedMember, tickets]);

  const selectedMemberReports = useMemo(() => {
    if (!selectedMember || selectedMember.role !== 'technician') return [];
    return reports
      .filter(
        (r) =>
          r.submittedBy === selectedMember.name || r.employeeName === selectedMember.name
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [selectedMember, reports]);

  const selectedMemberLeads = useMemo(() => {
    if (!selectedMember || selectedMember.role !== 'salesperson') return [];
    return leads
      .filter(
        (l) =>
          (l.salespersonId && l.salespersonId === selectedMember.id) ||
          l.assignedSalesperson === selectedMember.name
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [selectedMember, leads]);

  // Filtered & sorted members calculation
  const filteredMembers = useMemo(() => {
    return teamMembers
      .filter((m) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesName = m.name.toLowerCase().includes(q);
          const matchesId = m.employeeId.toLowerCase().includes(q);
          const matchesEmail = m.email.toLowerCase().includes(q);
          const matchesPhone = m.phone.toLowerCase().includes(q);
          const matchesLocation = m.location.toLowerCase().includes(q);
          if (!matchesName && !matchesId && !matchesEmail && !matchesPhone && !matchesLocation) {
            return false;
          }
        }

        if (roleFilter !== 'all' && m.role !== roleFilter) {
          return false;
        }

        if (statusFilter !== 'all') {
          if (statusFilter === 'active' || statusFilter === 'inactive') {
            if (m.status !== statusFilter) return false;
          } else if (statusFilter === 'on_leave') {
            if (m.role !== 'salesperson' || m.accountStatus !== 'on_leave') return false;
          } else {
            // Technician availability filter
            if (m.role !== 'technician' || (m.availability || 'available') !== statusFilter) {
              return false;
            }
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name_asc') {
          return a.name.localeCompare(b.name);
        }
        const dateA = a.joinedDate ? new Date(a.joinedDate).getTime() : 0;
        const dateB = b.joinedDate ? new Date(b.joinedDate).getTime() : 0;
        return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
      });
  }, [teamMembers, searchQuery, roleFilter, statusFilter, sortBy]);

  // Handle open add modal
  const handleOpenAddModal = () => {
    setAddName('');
    setAddRole('technician');
    setAddPhone('');
    setAddEmail('');
    setAddLocation(SERVICE_AREAS[0]);
    setAddSkills(['Solar Panel', 'Inverter']);
    setAddStatus('active');
    setAddErrors({});
    setIsAddModalOpen(true);
  };

  // Switch role in add modal
  const handleAddRoleChange = (newRole: EmployeeRole) => {
    setAddRole(newRole);
    setAddLocation(newRole === 'technician' ? SERVICE_AREAS[0] : SALES_REGIONS[0]);
  };

  // Submit Add Member
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!addName.trim()) {
      errors.name = 'Full employee name is required.';
    }

    if (!addPhone.trim()) {
      errors.phone = 'Contact phone number is required.';
    } else {
      const digits = addPhone.replace(/\D/g, '');
      if (digits.length < 10) {
        errors.phone = 'Please enter a valid phone number (at least 10 digits).';
      }
    }

    if (!addEmail.trim()) {
      errors.email = 'Corporate email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addEmail.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!addLocation.trim()) {
      errors.location = addRole === 'technician' ? 'Service area is required.' : 'Sales region is required.';
    }

    if (addRole === 'technician' && addSkills.length === 0) {
      errors.skills = 'Select at least one equipment category skill.';
    }

    setAddErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const res = addTeamMember({
      name: addName.trim(),
      role: addRole,
      phone: addPhone.trim(),
      email: addEmail.trim().toLowerCase(),
      location: addLocation.trim(),
      status: addStatus,
      skills: addRole === 'technician' ? addSkills : undefined,
    });

    if (!res.success) {
      showNotification('warning', res.message);
      return;
    }

    showNotification('success', res.message);
    setIsAddModalOpen(false);
  };

  // Open member details modal (optional direct edit mode)
  const handleOpenMemberDetails = (member: TeamMember, startInEdit = false) => {
    setSelectedMemberId(member.id);
    setIsEditMode(startInEdit);
    setEditName(member.name);
    setEditPhone(member.phone);
    setEditEmail(member.email);
    setEditLocation(member.location);
    setEditSkills(member.skills || []);
    setEditSpecialization(member.specialization || '');
    setEditAvailability(member.availability || 'available');
    setEditMaxCapacity(String(member.maxCapacity ?? 5));
    setEditAccountStatus(member.accountStatus || (member.status === 'inactive' ? 'inactive' : 'active'));
    setEditMonthlyRevenue(String(member.monthlyRevenueInr ?? 0));
    setEditMonthlyTarget(String(member.monthlyTargetInr ?? 0));
    setEditErrors({});
  };

  // Submit Edit Member
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;

    const errors: Record<string, string> = {};

    if (!editName.trim()) {
      errors.name = 'Employee name is required.';
    }

    if (!editPhone.trim()) {
      errors.phone = 'Phone number is required.';
    } else {
      const digits = editPhone.replace(/\D/g, '');
      if (digits.length < 10) {
        errors.phone = 'Please enter a valid phone number.';
      }
    }

    if (!editEmail.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!editLocation.trim()) {
      errors.location = 'Assigned region/zone is required.';
    }

    if (selectedMember.role === 'technician') {
      if (editSkills.length === 0) {
        errors.skills = 'At least one equipment skill must be specified.';
      }
      const cap = Number(editMaxCapacity);
      if (!Number.isFinite(cap) || cap < 1 || cap > 20) {
        errors.maxCapacity = 'Capacity must be between 1 and 20.';
      }
    } else {
      const rev = Number(editMonthlyRevenue);
      const tgt = Number(editMonthlyTarget);
      if (Number.isNaN(rev) || rev < 0) {
        errors.monthlyRevenue = 'Monthly revenue cannot be negative.';
      }
      if (Number.isNaN(tgt) || tgt < 0) {
        errors.monthlyTarget = 'Monthly target cannot be negative.';
      }
    }

    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const res = updateTeamMember(
      selectedMember.id,
      selectedMember.role === 'technician'
        ? {
            name: editName.trim(),
            phone: editPhone.trim(),
            email: editEmail.trim().toLowerCase(),
            location: editLocation.trim(),
            skills: editSkills,
            specialization: editSpecialization.trim() || undefined,
            availability: editAvailability,
            maxCapacity: Number(editMaxCapacity),
          }
        : {
            name: editName.trim(),
            phone: editPhone.trim(),
            email: editEmail.trim().toLowerCase(),
            location: editLocation.trim(),
            accountStatus: editAccountStatus,
            status: editAccountStatus === 'inactive' ? 'inactive' : 'active',
            monthlyRevenueInr: Number(editMonthlyRevenue),
            monthlyTargetInr: Number(editMonthlyTarget),
          }
    );

    if (!res.success) {
      showNotification('warning', res.message);
      return;
    }

    showNotification('success', res.message);
    setIsEditMode(false);
  };

  // Confirm status change (Activate / Deactivate)
  const handleConfirmStatusChange = () => {
    if (!confirmStatusMember) return;

    const targetStatus: EmployeeStatus =
      confirmStatusMember.status === 'active' ? 'inactive' : 'active';

    const res = setMemberStatus(confirmStatusMember.id, targetStatus);

    if (res.warning) {
      showNotification('warning', `${res.message} ${res.warning}`);
    } else {
      showNotification('success', res.message);
    }

    setConfirmStatusMember(null);
  };

  const hasActiveFilters =
    searchQuery !== '' ||
    roleFilter !== 'all' ||
    statusFilter !== 'all' ||
    sortBy !== 'name_asc';

  const resetFilters = () => {
    setSearchQuery('');
    setRoleFilter('all');
    setStatusFilter('all');
    setSortBy('name_asc');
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
              : notification.type === 'warning'
              ? 'bg-[#FFFAEB] border-[#FEDF89] text-[#B54708]'
              : 'bg-[#EFF8FF] border-[#B2DDFF] text-[#175CD3]'
          )}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#B54708]" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#067647]" />
            )}
            <span className="font-medium leading-relaxed">{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="p-1 hover:opacity-75 transition-opacity shrink-0 ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        title="Team"
        description="Manage technicians and salespeople across SP Solar Solutions."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAddModal}
            icon={<UserPlus className="w-3.5 h-3.5" />}
          >
            Add Team Member
          </Button>
        }
      />

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Employees"
          value={totalMembersCount}
          subtitle="Technicians and salespeople"
          icon={<Users className="w-[18px] h-[18px]" />}
          accentColor="navy"
        />
        <KpiCard
          title="Technicians"
          value={techniciansCount}
          subtitle="Field service specialists"
          icon={<Wrench className="w-[18px] h-[18px]" />}
          accentColor="info"
        />
        <KpiCard
          title="Salespeople"
          value={salespeopleCount}
          subtitle="Sales and lead consultants"
          icon={<Briefcase className="w-[18px] h-[18px]" />}
          accentColor="gold"
        />
        <KpiCard
          title="Active Employees"
          value={activeEmployeesCount}
          subtitle="Eligible for assignments"
          icon={<UserCheck className="w-[18px] h-[18px]" />}
          accentColor="success"
        />
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          {/* Search Box */}
          <div className="sm:col-span-2 lg:col-span-5 relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, email, or phone..."
              aria-label="Search team members"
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

          {/* Role Filter */}
          <div className="lg:col-span-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | EmployeeRole)}
              aria-label="Filter by employee role"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Roles</option>
              <option value="technician">Technicians</option>
              <option value="salesperson">Salespeople</option>
            </select>
          </div>

          {/* Status / Availability Filter */}
          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status or availability"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Statuses</option>
              <optgroup label="Account Status">
                <option value="active">Active</option>
                <option value="on_leave">On Leave (Sales)</option>
                <option value="inactive">Inactive</option>
              </optgroup>
              <optgroup label="Technician Availability">
                <option value="available">Available</option>
                <option value="on_site">On Site</option>
                <option value="busy">Busy</option>
                <option value="unavailable">Off Duty</option>
              </optgroup>
            </select>
          </div>

          {/* Sort Order */}
          <div className="lg:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort team members"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="name_asc">Sort: Name (A–Z)</option>
              <option value="newest">Sort: Newest Added</option>
              <option value="oldest">Sort: Oldest Added</option>
            </select>
          </div>
        </div>

        {/* Result Count & Clear Filters */}
        <div className="flex items-center justify-between text-xs text-[#667085] pt-2 border-t border-[#F0F2F5]">
          <span>
            Showing <strong className="text-[#001735]">{filteredMembers.length}</strong> of{' '}
            {totalMembersCount} employees
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-[#C48E28] hover:text-[#001735] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Filters
            </button>
          )}
        </div>
      </Card>

      {/* Team Members List (Mobile Cards + Desktop Table) */}
      <Card>
        {filteredMembers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Team Members Found"
              description={
                hasActiveFilters
                  ? 'No employee matched your search query or selected filters.'
                  : 'No employees registered in the system yet.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile / Small Tablet Card List */}
            <div className="md:hidden divide-y divide-[#F0F2F5]">
              {filteredMembers.map((member) => {
                const isTech = member.role === 'technician';
                const isActive = member.status === 'active';

                return (
                  <div
                    key={member.id}
                    onClick={() => handleOpenMemberDetails(member)}
                    className="p-4 space-y-3 hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'w-9 h-9 rounded-full font-bold flex items-center justify-center text-xs shrink-0',
                            isTech
                              ? 'bg-[#001735] text-[#F2C66D]'
                              : 'bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/70'
                          )}
                        >
                          {member.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#001735] truncate">
                            {member.name}
                          </div>
                          <div className="text-[11px] text-[#667085] flex items-center gap-1.5">
                            <span>{member.employeeId}</span>
                            <span>•</span>
                            <span className="capitalize">{member.role}</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant={isActive ? 'success' : 'danger'} size="sm">
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-xs text-[#475467]">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                        <span>{member.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#DDA746] shrink-0" />
                        <span className="truncate">{member.location}</span>
                      </div>
                      {isTech ? (
                        <div className="text-[11px] text-[#667085] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
                          <span className="font-medium text-[#001735]">
                            {getAvailabilityLabel(member.availability)}
                          </span>
                          <span>
                            Load: {member.activeTicketsCount ?? 0} / {member.maxCapacity ?? '—'}
                          </span>
                          {member.rating != null && (
                            <span className="inline-flex items-center gap-0.5">
                              <Star className="w-3 h-3 text-[#DDA746]" />
                              {member.rating.toFixed(1)}
                            </span>
                          )}
                        </div>
                      ) : (
                        (() => {
                          const st = salespersonLeadStats.get(member.id);
                          const ach = calcTargetAchievement(
                            member.monthlyRevenueInr,
                            member.monthlyTargetInr
                          );
                          return (
                            <div className="text-[11px] text-[#667085] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
                              <span>{st?.total ?? 0} leads ({st?.qualified ?? 0} qual)</span>
                              <span>
                                Rev: {formatCurrency(member.monthlyRevenueInr ?? 0)}
                                {ach != null ? ` (${ach}%)` : ''}
                              </span>
                            </div>
                          );
                        })()
                      )}
                    </div>

                    <div
                      className="flex items-center justify-end gap-1.5 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => handleOpenMemberDetails(member)}
                        icon={<Eye className="w-3.5 h-3.5" />}
                      >
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => handleOpenMemberDetails(member, true)}
                        icon={<Edit2 className="w-3 h-3" />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          'h-8 px-2.5 text-xs',
                          isActive
                            ? 'text-[#B91C1C] border-[#FECACA] hover:bg-[#FEF3F2]'
                            : 'text-[#15803D] border-[#BBF7D0] hover:bg-[#ECFDF3]'
                        )}
                        onClick={() => setConfirmStatusMember(member)}
                      >
                        {isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#EAECF0] text-xs text-[#667085] font-semibold">
                    <th className="py-3.5 px-4">Employee</th>
                    <th className="py-3.5 px-3">Role</th>
                    <th className="py-3.5 px-3">Contact</th>
                    <th className="py-3.5 px-3">Performance / Workload</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5] text-[13px] text-[#001735]">
                  {filteredMembers.map((member) => {
                    const isTech = member.role === 'technician';
                    const isActive = member.status === 'active';

                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-[#F5F6F8]/70 transition-colors group cursor-pointer"
                        onClick={() => handleOpenMemberDetails(member)}
                      >
                        {/* Employee Name & Avatar */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                'w-9 h-9 rounded-full font-bold flex items-center justify-center text-xs shrink-0',
                                isTech
                                  ? 'bg-[#001735] text-[#F2C66D]'
                                  : 'bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/70'
                              )}
                            >
                              {member.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#001735] group-hover:text-[#C48E28] transition-colors truncate">
                                {member.name}
                              </div>
                              <span className="text-[11px] text-[#667085] truncate block max-w-[180px]">
                                {member.employeeId}
                                {member.joinedDate ? ` · ${formatDate(member.joinedDate)}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Role Badge */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {isTech ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFF8FF] text-[#0369A1] border border-[#BAE6FD]">
                              <Wrench className="w-3 h-3" />
                              Technician
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/70">
                              <Briefcase className="w-3 h-3" />
                              Salesperson
                            </span>
                          )}
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="space-y-0.5 text-xs text-[#475467]">
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                              <span>{member.phone}</span>
                            </div>
                            <div className="text-[11px] text-[#667085] truncate max-w-[170px]">
                              {member.email}
                            </div>
                          </div>
                        </td>

                        {/* Role-specific Performance / Workload */}
                        <td className="py-3.5 px-3">
                          {isTech ? (
                            <div className="space-y-0.5 text-xs">
                              <div className="font-medium text-[#001735] truncate max-w-[200px]">
                                {member.specialization || (member.skills || []).join(', ') || '—'}
                              </div>
                              <div className="text-[11px] text-[#667085] flex items-center gap-2 whitespace-nowrap">
                                <span>
                                  {member.activeTicketsCount ?? 0} / {member.maxCapacity ?? '—'} jobs
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Star className="w-3 h-3 text-[#DDA746]" />
                                  {member.rating != null ? member.rating.toFixed(1) : '—'}
                                </span>
                                <span>
                                  {member.avgResolutionHours != null
                                    ? `${member.avgResolutionHours}h avg`
                                    : '—'}
                                </span>
                              </div>
                            </div>
                          ) : (
                            (() => {
                              const st = salespersonLeadStats.get(member.id);
                              const ach = calcTargetAchievement(
                                member.monthlyRevenueInr,
                                member.monthlyTargetInr
                              );
                              return (
                                <div className="space-y-0.5 text-xs">
                                  <div className="font-medium text-[#001735] whitespace-nowrap">
                                    {st?.total ?? 0} leads · {st?.qualified ?? 0} qual · {st?.followUp ?? 0} f/u
                                  </div>
                                  <div className="text-[11px] text-[#667085] whitespace-nowrap">
                                    {formatCurrency(member.monthlyRevenueInr ?? 0)}
                                    {(member.monthlyTargetInr ?? 0) > 0
                                      ? ` / ${formatCurrency(member.monthlyTargetInr ?? 0)} (${ach}%)`
                                      : ''}
                                  </div>
                                </div>
                              );
                            })()
                          )}
                        </td>

                        {/* Status / Availability */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {isTech ? (
                            <Badge
                              variant={
                                member.availability === 'available'
                                  ? 'success'
                                  : member.availability === 'on_site'
                                  ? 'info'
                                  : member.availability === 'busy'
                                  ? 'gold'
                                  : 'neutral'
                              }
                              size="sm"
                            >
                              {getAvailabilityLabel(member.availability)}
                            </Badge>
                          ) : (
                            <Badge
                              variant={
                                member.accountStatus === 'on_leave'
                                  ? 'gold'
                                  : isActive
                                  ? 'success'
                                  : 'danger'
                              }
                              size="sm"
                            >
                              {getAccountStatusLabel(
                                member.accountStatus || (isActive ? 'active' : 'inactive')
                              )}
                            </Badge>
                          )}
                        </td>

                        {/* Actions */}
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenMemberDetails(member, true)}
                              className="p-1.5 text-[#667085] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-lg transition-colors cursor-pointer"
                              title="Edit employee"
                              aria-label={`Edit ${member.name}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 text-xs"
                              onClick={() => handleOpenMemberDetails(member)}
                              icon={<Eye className="w-3.5 h-3.5" />}
                            >
                              View
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              className={cn(
                                'h-8 px-2.5 text-xs',
                                isActive
                                  ? 'text-[#B91C1C] border-[#FECACA] hover:bg-[#FEF3F2]'
                                  : 'text-[#15803D] border-[#BBF7D0] hover:bg-[#ECFDF3]'
                              )}
                              onClick={() => setConfirmStatusMember(member)}
                              title={isActive ? 'Deactivate employee' : 'Activate employee'}
                            >
                              {isActive ? (
                                <>
                                  <PowerOff className="w-3.5 h-3.5" />
                                  <span className="hidden xl:inline ml-1">Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span className="hidden xl:inline ml-1">Activate</span>
                                </>
                              )}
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

      {/* Add Team Member Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Team Member"
        description="Add a new technician or salesperson"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-[11px] text-[#667085] hidden sm:inline">
              * Required operational fields
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleAddSubmit}
                icon={<UserPlus className="w-3.5 h-3.5" />}
              >
                Register Member
              </Button>
            </div>
          </div>
        }
      >
        <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
          {/* Role Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1.5">
              Employee Role *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleAddRoleChange('technician')}
                className={cn(
                  'p-3 rounded-xl border flex items-center gap-2.5 transition-all text-left',
                  addRole === 'technician'
                    ? 'border-[#001735] bg-[#001735] text-white shadow-xs'
                    : 'border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F9FAFB]'
                )}
              >
                <Wrench className={cn('w-4 h-4', addRole === 'technician' ? 'text-[#F2C66D]' : 'text-[#667085]')} />
                <div>
                  <div className="font-bold text-xs">Technician</div>
                  <div className={cn('text-[10px]', addRole === 'technician' ? 'text-[#98A2B3]' : 'text-[#667085]')}>
                    Field service & repairs
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleAddRoleChange('salesperson')}
                className={cn(
                  'p-3 rounded-xl border flex items-center gap-2.5 transition-all text-left',
                  addRole === 'salesperson'
                    ? 'border-[#DDA746] bg-[#DDA746] text-[#001126] shadow-xs'
                    : 'border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F9FAFB]'
                )}
              >
                <Briefcase className={cn('w-4 h-4', addRole === 'salesperson' ? 'text-[#001126]' : 'text-[#667085]')} />
                <div>
                  <div className="font-bold text-xs">Salesperson</div>
                  <div className={cn('text-[10px]', addRole === 'salesperson' ? 'text-[#344054]' : 'text-[#667085]')}>
                    Commercial pipeline & leads
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">
              Full Employee Name *
            </label>
            <input
              type="text"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              placeholder="e.g. Ramesh Chandra"
              className={cn(
                'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                addErrors.name
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : 'border-[#E4E7EC] focus:border-[#DDA746] focus:ring-[#DDA746]'
              )}
            />
            {addErrors.name && (
              <p className="text-[11px] text-red-600 mt-1 font-medium">{addErrors.name}</p>
            )}
          </div>

          {/* Phone & Email Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                value={addPhone}
                onChange={(e) => setAddPhone(e.target.value)}
                placeholder="+91 98765 00000"
                className={cn(
                  'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                  addErrors.phone
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-[#E4E7EC] focus:border-[#DDA746] focus:ring-[#DDA746]'
                )}
              />
              {addErrors.phone && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{addErrors.phone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                placeholder="name@spsolar.in"
                className={cn(
                  'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                  addErrors.email
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-[#E4E7EC] focus:border-[#DDA746] focus:ring-[#DDA746]'
                )}
              />
              {addErrors.email && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{addErrors.email}</p>
              )}
            </div>
          </div>

          {/* Location: Zone or Sales Region */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">
              {addRole === 'technician' ? 'Assigned Service Area *' : 'Sales Region *'}
            </label>
            <select
              value={addLocation}
              onChange={(e) => setAddLocation(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-lg text-[#172033] focus:outline-none focus:ring-1 focus:ring-[#DDA746]"
            >
              {(addRole === 'technician' ? SERVICE_AREAS : SALES_REGIONS).map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            {addErrors.location && (
              <p className="text-[11px] text-red-600 mt-1 font-medium">{addErrors.location}</p>
            )}
          </div>

          {/* Technician Equipment Categories (Skills) */}
          {addRole === 'technician' && (
            <div>
              <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                Supported Equipment Specializations *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SKILL_OPTIONS.map((skill) => {
                  const isChecked = addSkills.includes(skill);
                  return (
                    <label
                      key={skill}
                      className={cn(
                        'flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer select-none transition-colors',
                        isChecked
                          ? 'border-[#DDA746] bg-[#FFFAEB] text-[#B54708] font-semibold'
                          : 'border-[#E4E7EC] text-[#344054] hover:bg-[#F9FAFB]'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          setAddSkills((prev) =>
                            isChecked ? prev.filter((s) => s !== skill) : [...prev, skill]
                          );
                        }}
                        className="rounded text-[#DDA746] focus:ring-[#DDA746] w-3.5 h-3.5"
                      />
                      <span>{skill}</span>
                    </label>
                  );
                })}
              </div>
              {addErrors.skills && (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{addErrors.skills}</p>
              )}
            </div>
          )}

          {/* Initial Status */}
          <div>
            <label className="block text-xs font-semibold text-[#172033] mb-1">
              Initial Operational Status
            </label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="radio"
                  name="addStatus"
                  value="active"
                  checked={addStatus === 'active'}
                  onChange={() => setAddStatus('active')}
                  className="text-[#DDA746] focus:ring-[#DDA746]"
                />
                <span className="font-medium text-[#172033]">Active (Eligible for assignments)</span>
              </label>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="radio"
                  name="addStatus"
                  value="inactive"
                  checked={addStatus === 'inactive'}
                  onChange={() => setAddStatus('inactive')}
                  className="text-[#DDA746] focus:ring-[#DDA746]"
                />
                <span className="font-medium text-[#667085]">Inactive (Onboarding/Hold)</span>
              </label>
            </div>
          </div>

          {/* Prototype notice */}
          <div className="p-3 bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg flex items-start gap-2 text-[11px] text-[#667085]">
            <Shield className="w-4 h-4 text-[#98A2B3] shrink-0 mt-0.5" />
            <span>
              <strong>Frontend Prototype Notice:</strong> New team members are added to browser
              session memory and immediately available for ticket assignments and lead allocation.
            </span>
          </div>
        </form>
      </Modal>

      {/* View / Edit Employee Details Drawer / Modal */}
      <Modal
        isOpen={!!selectedMember}
        onClose={() => {
          setSelectedMemberId(null);
          setIsEditMode(false);
        }}
        title={
          selectedMember
            ? `${selectedMember.name} — ${selectedMember.employeeId}`
            : 'Employee Profile'
        }
        description={
          isEditMode
            ? 'Edit contact details, area, and role settings'
            : 'Profile, current work, and login details'
        }
        footer={
          selectedMember && (
            <div className="flex items-center justify-between w-full">
              {!isEditMode ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                      selectedMember.status === 'active'
                        ? 'text-[#B42318] border-[#FECDCA] hover:bg-[#FEF3F2]'
                        : 'text-[#027A48] border-[#ABEFC6] hover:bg-[#ECFDF3]'
                    )}
                    onClick={() => {
                      setConfirmStatusMember(selectedMember);
                    }}
                  >
                    {selectedMember.status === 'active' ? (
                      <>
                        <PowerOff className="w-3.5 h-3.5 mr-1" />
                        Deactivate Employee
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5 mr-1" />
                        Activate Employee
                      </>
                    )}
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedMemberId(null)}
                    >
                      Close
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setIsEditMode(true)}
                      icon={<Edit2 className="w-3.5 h-3.5" />}
                    >
                      Edit Info
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditMode(false)}
                  >
                    Cancel Edit
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleEditSubmit}
                    icon={<Check className="w-3.5 h-3.5" />}
                  >
                    Save Changes
                  </Button>
                </>
              )}
            </div>
          )
        }
      >
        {selectedMember && (
          <div className="space-y-4 text-xs">
            {!isEditMode ? (
              // READ-ONLY VIEW
              <>
                {/* Header profile snapshot */}
                <div className="p-4 bg-[#F7F8FA] rounded-xl border border-[#E4E7EC] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-full font-bold flex items-center justify-center text-sm shrink-0',
                        selectedMember.role === 'technician'
                          ? 'bg-[#001735] text-[#F2C66D]'
                          : 'bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]'
                      )}
                    >
                      {selectedMember.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#172033]">{selectedMember.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-[10px] text-[#475467] bg-white px-1.5 py-0.2 rounded border border-[#E4E7EC]">
                          {selectedMember.employeeId}
                        </span>
                        {selectedMember.role === 'technician' ? (
                          <Badge variant="navy" size="sm">
                            <Wrench className="w-3 h-3 mr-1" /> Technician
                          </Badge>
                        ) : (
                          <Badge variant="gold" size="sm">
                            <Briefcase className="w-3 h-3 mr-1" /> Salesperson
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    {selectedMember.status === 'active' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#027A48] border border-[#ABEFC6]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F04438]" /> Inactive
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-white rounded-lg border border-[#E4E7EC] space-y-1">
                    <span className="text-[10px] font-bold text-[#667085] uppercase">
                      Phone Number
                    </span>
                    <div className="font-semibold text-xs text-[#172033] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {selectedMember.phone}
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-[#E4E7EC] space-y-1">
                    <span className="text-[10px] font-bold text-[#667085] uppercase">
                      Corporate Email
                    </span>
                    <div className="font-semibold text-xs text-[#172033] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#98A2B3]" />
                      <span className="truncate">{selectedMember.email}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-[#E4E7EC] space-y-1 sm:col-span-2">
                    <span className="text-[10px] font-bold text-[#667085] uppercase">
                      {selectedMember.role === 'technician' ? 'Service Area' : 'Sales Region'}
                    </span>
                    <div className="font-semibold text-xs text-[#172033] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {selectedMember.location}
                    </div>
                  </div>
                </div>

                {/* Role Specific Section */}
                {selectedMember.role === 'technician' ? (
                  <div className="space-y-3">
                    <div className="p-3.5 bg-white rounded-xl border border-[#E4E7EC] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#172033] flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#DDA746]" />
                          Technician Profile & Workload
                        </span>
                        <span className="text-[11px] text-[#667085]">
                          Availability:{' '}
                          <strong className="text-[#001735]">
                            {getAvailabilityLabel(selectedMember.availability)}
                          </strong>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                          <div className="text-base font-bold text-[#001735]">
                            {selectedMember.activeTicketsCount ?? 0} / {selectedMember.maxCapacity ?? '—'}
                          </div>
                          <div className="text-[10px] text-[#667085]">Active / Max</div>
                        </div>
                        <div className="p-2 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                          <div className="text-base font-bold text-[#027A48]">
                            {selectedMember.completedTicketsCount ?? 0}
                          </div>
                          <div className="text-[10px] text-[#667085]">Completed</div>
                        </div>
                        <div className="p-2 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                          <div className="text-base font-bold text-[#001735] inline-flex items-center gap-0.5">
                            <Star className="w-3.5 h-3.5 text-[#DDA746]" />
                            {selectedMember.rating != null ? selectedMember.rating.toFixed(1) : '—'}
                          </div>
                          <div className="text-[10px] text-[#667085]">Rating</div>
                        </div>
                        <div className="p-2 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                          <div className="text-base font-bold text-[#001735] inline-flex items-center gap-0.5">
                            <Clock className="w-3.5 h-3.5 text-[#98A2B3]" />
                            {selectedMember.avgResolutionHours != null
                              ? `${selectedMember.avgResolutionHours}h`
                              : '—'}
                          </div>
                          <div className="text-[10px] text-[#667085]">Avg Resolution</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {selectedMember.specialization && (
                          <span className="px-2 py-0.5 rounded-md bg-[#EFF8FF] text-[#0369A1] font-medium border border-[#BAE6FD]">
                            {selectedMember.specialization}
                          </span>
                        )}
                        {(selectedMember.skills || []).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-md bg-[#F2F4F7] text-[#344054] font-medium border border-[#E4E7EC]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Assigned Tickets */}
                    <div className="p-3.5 bg-white rounded-xl border border-[#E4E7EC] space-y-2">
                      <div className="font-bold text-xs text-[#172033] flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#DDA746]" />
                        Assigned Tickets ({selectedMemberTickets.length})
                      </div>
                      {selectedMemberTickets.length === 0 ? (
                        <p className="text-[11px] text-[#667085]">No tickets assigned.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto">
                          {selectedMemberTickets.slice(0, 6).map((t) => (
                            <button
                              type="button"
                              key={t.id}
                              onClick={() =>
                                navigate(`/admin/tickets?ticket=${encodeURIComponent(t.ticketNumber)}`)
                              }
                              className="w-full p-2 rounded-lg border border-[#EAECF0] hover:border-[#DDA746] bg-[#F7F8FA] hover:bg-white text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-[#001735]">{t.ticketNumber}</span>
                                <span className="text-[#667085] ml-1.5 truncate">
                                  {t.issue || t.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Badge variant={t.status === 'resolved' || t.status === 'closed' ? 'success' : 'gold'} size="sm">
                                  {t.status.replace(/_/g, ' ')}
                                </Badge>
                                <ExternalLink className="w-3 h-3 text-[#667085]" />
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Recent Daily Work Reports */}
                    <div className="p-3.5 bg-white rounded-xl border border-[#E4E7EC] space-y-2">
                      <div className="font-bold text-xs text-[#172033] flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#DDA746]" />
                        Recent Daily Reports ({selectedMemberReports.length})
                      </div>
                      {selectedMemberReports.length === 0 ? (
                        <p className="text-[11px] text-[#667085]">No daily reports submitted.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {selectedMemberReports.map((r) => (
                            <div
                              key={r.id}
                              className="p-2 rounded-lg border border-[#EAECF0] bg-[#F7F8FA] flex items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-[#001735]">{r.reportCode}</span>
                                <span className="text-[#667085] ml-1.5">{formatDate(r.date)}</span>
                              </div>
                              <Badge
                                variant={
                                  r.status === 'approved'
                                    ? 'success'
                                    : r.status === 'changes_requested'
                                    ? 'danger'
                                    : 'gold'
                                }
                                size="sm"
                              >
                                {r.status.replace(/_/g, ' ')}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  (() => {
                    const st = salespersonLeadStats.get(selectedMember.id) || {
                      total: 0,
                      active: 0,
                      followUp: 0,
                      qualified: 0,
                      rejected: 0,
                      won: 0,
                    };
                    const rev = selectedMember.monthlyRevenueInr ?? 0;
                    const tgt = selectedMember.monthlyTargetInr ?? 0;
                    const ach = calcTargetAchievement(rev, tgt);

                    return (
                      <div className="space-y-3">
                        <div className="p-3.5 bg-white rounded-xl border border-[#E4E7EC] space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-[#172033] flex items-center gap-1.5">
                              <Zap className="w-3.5 h-3.5 text-[#DDA746]" />
                              Sales Performance & Leads
                            </span>
                            <span className="text-[11px] text-[#667085] flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[#98A2B3]" />
                              Joined: {selectedMember.joinedDate ? formatDate(selectedMember.joinedDate) : '—'}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                            <div className="p-2 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                              <div className="text-base font-bold text-[#001735]">{st.total}</div>
                              <div className="text-[10px] text-[#667085]">Total Leads</div>
                            </div>
                            <div className="p-2 rounded-lg bg-[#EFF8FF] border border-[#BAE6FD]">
                              <div className="text-base font-bold text-[#0369A1]">{st.followUp}</div>
                              <div className="text-[10px] text-[#0369A1]">Follow Up</div>
                            </div>
                            <div className="p-2 rounded-lg bg-[#FFF8EB] border border-[#F2C66D]/70">
                              <div className="text-base font-bold text-[#9A6B16]">{st.qualified}</div>
                              <div className="text-[10px] text-[#9A6B16]">Qualified</div>
                            </div>
                            <div className="p-2 rounded-lg bg-[#FEF3F2] border border-[#FECACA]">
                              <div className="text-base font-bold text-[#B91C1C]">{st.rejected}</div>
                              <div className="text-[10px] text-[#B91C1C]">Rejected</div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E4E7EC] text-center">
                            <div className="p-2.5 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                              <div className="text-sm font-bold text-[#001735]">
                                {formatCurrency(rev)}
                              </div>
                              <div className="text-[10px] text-[#667085]">Monthly Revenue (INR)</div>
                            </div>
                            <div className="p-2.5 rounded-lg bg-[#F7F8FA] border border-[#E4E7EC]">
                              <div className="text-sm font-bold text-[#001735]">
                                {tgt > 0 ? formatCurrency(tgt) : '—'}
                              </div>
                              <div className="text-[10px] text-[#667085]">Monthly Target (INR)</div>
                            </div>
                            <div className="p-2.5 rounded-lg bg-[#ECFDF3] border border-[#ABEFC6]">
                              <div className="text-sm font-bold text-[#027A48]">
                                {ach != null ? `${ach}%` : '—'}
                              </div>
                              <div className="text-[10px] text-[#027A48]">Target Achievement</div>
                            </div>
                          </div>

                          <div className="text-[11px] text-[#667085] flex items-center justify-between pt-1">
                            <span>
                              Account Status:{' '}
                              <strong className="text-[#001735]">
                                {getAccountStatusLabel(
                                  selectedMember.accountStatus ||
                                    (selectedMember.status === 'inactive' ? 'inactive' : 'active')
                                )}
                              </strong>
                            </span>
                            <span className="text-[10px]">
                              Revenue is tracked separately from estimated lead value.
                            </span>
                          </div>
                        </div>

                        {/* Assigned Leads */}
                        <div className="p-3.5 bg-white rounded-xl border border-[#E4E7EC] space-y-2">
                          <div className="font-bold text-xs text-[#172033] flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5 text-[#DDA746]" />
                            Assigned Leads ({selectedMemberLeads.length})
                          </div>
                          {selectedMemberLeads.length === 0 ? (
                            <p className="text-[11px] text-[#667085]">No leads assigned.</p>
                          ) : (
                            <div className="space-y-1.5 max-h-40 overflow-y-auto">
                              {selectedMemberLeads.slice(0, 8).map((l) => (
                                <button
                                  type="button"
                                  key={l.id}
                                  onClick={() =>
                                    navigate(`/admin/leads?lead=${encodeURIComponent(l.leadNumber)}`)
                                  }
                                  className="w-full p-2 rounded-lg border border-[#EAECF0] hover:border-[#DDA746] bg-[#F7F8FA] hover:bg-white text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <span className="font-semibold text-[#001735]">{l.leadNumber}</span>
                                    <span className="text-[#667085] ml-1.5 truncate">
                                      {l.customerName}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <Badge
                                      variant={
                                        l.status === 'won'
                                          ? 'success'
                                          : l.status === 'lost' || l.status === 'rejected'
                                          ? 'danger'
                                          : 'gold'
                                      }
                                      size="sm"
                                    >
                                      {l.status.replace(/_/g, ' ')}
                                    </Badge>
                                    <ExternalLink className="w-3 h-3 text-[#667085]" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="p-2.5 bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg flex items-start gap-2 text-[11px] text-[#667085]">
                          <Shield className="w-3.5 h-3.5 text-[#98A2B3] shrink-0 mt-0.5" />
                          <span>
                            Account status is stored locally in session state and does not disable or control actual mobile app login access.
                          </span>
                        </div>
                      </div>
                    );
                  })()
                )}

                {/* Prototype Login Details (Technician or Salesperson) */}
                <DemoLoginDetailsCard
                  key={selectedMember.id}
                  loginDetails={selectedMember.demoLogin}
                  entityLabel={selectedMember.role === 'technician' ? 'technician' : 'salesperson'}
                  onSave={(details) => {
                    const res = updateTeamMember(selectedMember.id, { demoLogin: details });
                    if (res.success) {
                      showNotification(
                        'success',
                        details
                          ? `Demo login details saved for ${selectedMember.name}.`
                          : `Demo login details cleared for ${selectedMember.name}.`
                      );
                    }
                  }}
                />
              </>
            ) : (
              // EDIT FORM
              <form onSubmit={handleEditSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Employee Name *
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={cn(
                      'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                      editErrors.name
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-[#E4E7EC] focus:ring-[#DDA746]'
                    )}
                  />
                  {editErrors.name && (
                    <p className="text-[11px] text-red-600 mt-1">{editErrors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#172033] mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className={cn(
                        'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                        editErrors.phone
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-[#E4E7EC] focus:ring-[#DDA746]'
                      )}
                    />
                    {editErrors.phone && (
                      <p className="text-[11px] text-red-600 mt-1">{editErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#172033] mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className={cn(
                        'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                        editErrors.email
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-[#E4E7EC] focus:ring-[#DDA746]'
                      )}
                    />
                    {editErrors.email && (
                      <p className="text-[11px] text-red-600 mt-1">{editErrors.email}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    {selectedMember.role === 'technician' ? 'Assigned Service Area *' : 'Sales Region *'}
                  </label>
                  <select
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-lg text-[#172033] focus:outline-none focus:ring-1 focus:ring-[#DDA746]"
                  >
                    {(selectedMember.role === 'technician' ? SERVICE_AREAS : SALES_REGIONS).map(
                      (loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      )
                    )}
                  </select>
                  {editErrors.location && (
                    <p className="text-[11px] text-red-600 mt-1">{editErrors.location}</p>
                  )}
                </div>

                {selectedMember.role === 'technician' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#172033] mb-1">
                          Specialization
                        </label>
                        <input
                          type="text"
                          value={editSpecialization}
                          onChange={(e) => setEditSpecialization(e.target.value)}
                          placeholder="e.g. Inverter Diagnostics"
                          className="w-full px-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-lg text-[#172033] focus:outline-none focus:ring-1 focus:ring-[#DDA746]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#172033] mb-1">
                          Availability
                        </label>
                        <select
                          value={editAvailability}
                          onChange={(e) =>
                            setEditAvailability(e.target.value as TechnicianAvailability)
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-lg text-[#172033] focus:outline-none focus:ring-1 focus:ring-[#DDA746]"
                        >
                          <option value="available">Available</option>
                          <option value="on_site">On Site</option>
                          <option value="busy">Busy</option>
                          <option value="unavailable">Off Duty</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#172033] mb-1">
                          Max Capacity
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={editMaxCapacity}
                          onChange={(e) => setEditMaxCapacity(e.target.value)}
                          className={cn(
                            'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                            editErrors.maxCapacity
                              ? 'border-red-500 focus:ring-red-500'
                              : 'border-[#E4E7EC] focus:ring-[#DDA746]'
                          )}
                        />
                        {editErrors.maxCapacity && (
                          <p className="text-[11px] text-red-600 mt-1">{editErrors.maxCapacity}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#172033] mb-1.5">
                        Equipment Skills *
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {SKILL_OPTIONS.map((skill) => {
                          const isChecked = editSkills.includes(skill);
                          return (
                            <label
                              key={skill}
                              className={cn(
                                'flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer select-none',
                                isChecked
                                  ? 'border-[#DDA746] bg-[#FFFAEB] text-[#B54708] font-semibold'
                                  : 'border-[#E4E7EC] text-[#344054]'
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  setEditSkills((prev) =>
                                    isChecked ? prev.filter((s) => s !== skill) : [...prev, skill]
                                  );
                                }}
                                className="rounded text-[#DDA746] focus:ring-[#DDA746] w-3.5 h-3.5"
                              />
                              <span>{skill}</span>
                            </label>
                          );
                        })}
                      </div>
                      {editErrors.skills && (
                        <p className="text-[11px] text-red-600 mt-1">{editErrors.skills}</p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#172033] mb-1">
                          Account Status
                        </label>
                        <select
                          value={editAccountStatus}
                          onChange={(e) =>
                            setEditAccountStatus(e.target.value as SalespersonAccountStatus)
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-lg text-[#172033] focus:outline-none focus:ring-1 focus:ring-[#DDA746]"
                        >
                          <option value="active">Active</option>
                          <option value="on_leave">On Leave</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#172033] mb-1">
                          Monthly Revenue (INR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={editMonthlyRevenue}
                          onChange={(e) => setEditMonthlyRevenue(e.target.value)}
                          className={cn(
                            'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                            editErrors.monthlyRevenue
                              ? 'border-red-500 focus:ring-red-500'
                              : 'border-[#E4E7EC] focus:ring-[#DDA746]'
                          )}
                        />
                        {editErrors.monthlyRevenue && (
                          <p className="text-[11px] text-red-600 mt-1">{editErrors.monthlyRevenue}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#172033] mb-1">
                          Monthly Target (INR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={editMonthlyTarget}
                          onChange={(e) => setEditMonthlyTarget(e.target.value)}
                          className={cn(
                            'w-full px-3 py-2 text-xs bg-white border rounded-lg text-[#172033] focus:outline-none focus:ring-1',
                            editErrors.monthlyTarget
                              ? 'border-red-500 focus:ring-red-500'
                              : 'border-[#E4E7EC] focus:ring-[#DDA746]'
                          )}
                        />
                        {editErrors.monthlyTarget && (
                          <p className="text-[11px] text-red-600 mt-1">{editErrors.monthlyTarget}</p>
                        )}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg flex items-start gap-2 text-[11px] text-[#667085]">
                      <Shield className="w-3.5 h-3.5 text-[#98A2B3] shrink-0 mt-0.5" />
                      <span>
                        Account status is stored locally in session state and does not affect mobile app login access.
                      </span>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>
        )}
      </Modal>

      {/* Confirmation Dialog for Status Change (Deactivate / Activate) */}
      <Modal
        isOpen={!!confirmStatusMember}
        onClose={() => setConfirmStatusMember(null)}
        title={
          confirmStatusMember?.status === 'active'
            ? `Deactivate ${confirmStatusMember.name}?`
            : `Reactivate ${confirmStatusMember?.name}?`
        }
        description={
          confirmStatusMember?.status === 'active'
            ? 'Confirming deactivation will restrict new operational dispatches'
            : 'Reactivating will restore eligibility for new job dispatches and lead assignments'
        }
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmStatusMember(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              className={cn(
                confirmStatusMember?.status === 'active'
                  ? 'bg-[#B42318] hover:bg-[#912014] text-white border-none'
                  : 'bg-[#027A48] hover:bg-[#05603A] text-white border-none'
              )}
              onClick={handleConfirmStatusChange}
            >
              {confirmStatusMember?.status === 'active' ? 'Confirm Deactivation' : 'Confirm Activation'}
            </Button>
          </div>
        }
      >
        {confirmStatusMember && (
          <div className="space-y-3 text-xs">
            {confirmStatusMember.status === 'active' ? (
              <>
                <p className="text-[#344054] leading-relaxed">
                  Are you sure you want to deactivate{' '}
                  <strong className="text-[#172033]">{confirmStatusMember.name}</strong> (
                  {confirmStatusMember.employeeId})?
                </p>

                {/* Warning if technician has active tickets */}
                {confirmStatusMember.role === 'technician' &&
                  (confirmStatusMember.activeTicketsCount || 0) > 0 && (
                    <div className="p-3.5 bg-[#FFFAEB] border border-[#FEDF89] rounded-xl flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-[#B54708] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#B54708] leading-relaxed">
                        <strong>Active Job Warning:</strong> This technician currently has{' '}
                        <strong>{confirmStatusMember.activeTicketsCount}</strong> active ticket
                        assignment(s).
                        <p className="mt-1 text-[11px] opacity-90">
                          Deactivating will prevent new ticket dispatches, while active work orders
                          remain assigned to them until resolved or manually reassigned. Historical
                          work records remain untouched.
                        </p>
                      </div>
                    </div>
                  )}

                {/* Warning if salesperson has active leads */}
                {confirmStatusMember.role === 'salesperson' &&
                  (confirmStatusMember.activeLeadsCount || 0) > 0 && (
                    <div className="p-3.5 bg-[#FFFAEB] border border-[#FEDF89] rounded-xl flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-[#B54708] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#B54708] leading-relaxed">
                        <strong>Active Pipeline Warning:</strong> This representative is managing{' '}
                        <strong>{confirmStatusMember.activeLeadsCount}</strong> active opportunity
                        leads.
                        <p className="mt-1 text-[11px] opacity-90">
                          Deactivating will omit them from new lead intake selectors. Existing
                          opportunities stay linked to them to preserve client history.
                        </p>
                      </div>
                    </div>
                  )}

                <div className="p-3 bg-[#F7F8FA] border border-[#E4E7EC] rounded-lg text-[11px] text-[#667085]">
                  • Employee records, tickets, and submitted reports will not be deleted.
                  <br />• The employee can be reactivated at any time from this dashboard.
                </div>
              </>
            ) : (
              <p className="text-[#344054] leading-relaxed">
                Reactivating <strong className="text-[#172033]">{confirmStatusMember.name}</strong> will
                immediately make them eligible for ticket assignment dispatches and lead allocation.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
