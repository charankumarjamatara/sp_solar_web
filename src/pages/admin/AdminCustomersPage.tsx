import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  RotateCcw,
  Phone,
  Mail,
  MapPin,
  Eye,
  Edit2,
  X,
  CheckCircle2,
  Sun,
  Cpu,
  Calendar,
  ShieldCheck,
  Ticket as TicketIcon,
  ArrowUpRight,
  Zap,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { DemoLoginDetailsCard } from '../../components/admin/DemoLoginDetailsCard';
import { useCustomers } from '../../context/useCustomers';
import type {
  AdminCustomer,
  InstallationStatus,
  SolarInstallation,
  TicketStatus,
} from '../../types';
import { formatCustomerAddress } from '../../utils/adapters';
import { formatDate } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const INSTALLATION_STATUS_OPTIONS: { value: InstallationStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'UNDER_MAINTENANCE', label: 'Under Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'PENDING_INSPECTION', label: 'Pending Inspection' },
];

const INVERTER_STATUS_OPTIONS: { value: 'ONLINE' | 'OFFLINE' | 'WARNING'; label: string }[] = [
  { value: 'ONLINE', label: 'Online' },
  { value: 'WARNING', label: 'Warning' },
  { value: 'OFFLINE', label: 'Offline' },
];

interface CustomerFormState {
  name: string;
  phoneNumber: string;
  email: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

const EMPTY_CUSTOMER_FORM: CustomerFormState = {
  name: '',
  phoneNumber: '',
  email: '',
  street: '',
  city: 'Hyderabad',
  state: 'Telangana',
  postalCode: '',
  country: 'India',
};

interface InstallationFormState {
  systemName: string;
  capacityKw: string;
  installationDate: string;
  warrantyExpiryDate: string;
  status: InstallationStatus;
  panelModel: string;
  panelCount: string;
  panelCapacityKw: string;
  inverterModel: string;
  inverterSerialNumber: string;
  inverterCapacityKw: string;
  inverterStatus: 'ONLINE' | 'OFFLINE' | 'WARNING';
}

const EMPTY_INSTALLATION_FORM: InstallationFormState = {
  systemName: '',
  capacityKw: '',
  installationDate: new Date().toISOString().split('T')[0],
  warrantyExpiryDate: '',
  status: 'ACTIVE',
  panelModel: '',
  panelCount: '',
  panelCapacityKw: '',
  inverterModel: '',
  inverterSerialNumber: '',
  inverterCapacityKw: '',
  inverterStatus: 'ONLINE',
};

export const AdminCustomersPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    customers,
    getCustomerTickets,
    getCustomerInstallations,
    addCustomer,
    updateCustomer,
    addInstallation,
    updateInstallation,
  } = useCustomers();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InstallationStatus>('all');

  // Detail Drawer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Add / Edit Customer Modal state
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomer | null>(null);
  const [customerForm, setCustomerForm] = useState<CustomerFormState>(EMPTY_CUSTOMER_FORM);
  const [customerErrors, setCustomerErrors] = useState<Record<string, string>>({});

  // Add / Edit Installation Modal state
  const [isInstModalOpen, setIsInstModalOpen] = useState(false);
  const [instCustomerId, setInstCustomerId] = useState<string | null>(null);
  const [editingInst, setEditingInst] = useState<SolarInstallation | null>(null);
  const [instForm, setInstForm] = useState<InstallationFormState>(EMPTY_INSTALLATION_FORM);
  const [instErrors, setInstErrors] = useState<Record<string, string>>({});

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info'; message: string } | null>(
    null
  );

  const showNotification = (type: 'success' | 'info', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4500);
  };

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = customer.name.toLowerCase().includes(q);
        const matchesPhone = customer.phoneNumber.toLowerCase().includes(q);
        const matchesEmail = customer.email.toLowerCase().includes(q);
        const matchesCity = customer.address.city.toLowerCase().includes(q);
        const matchesStreet = customer.address.street.toLowerCase().includes(q);
        const matchesFullAddr = formatCustomerAddress(customer.address).toLowerCase().includes(q);
        if (
          !matchesName &&
          !matchesPhone &&
          !matchesEmail &&
          !matchesCity &&
          !matchesStreet &&
          !matchesFullAddr
        ) {
          return false;
        }
      }

      if (statusFilter !== 'all') {
        // Match customer's primary system status or any linked installation status
        const hasMatchingStatus =
          customer.systemStatus === statusFilter ||
          (customer.installations || []).some((inst) => inst.status === statusFilter);
        if (!hasMatchingStatus) return false;
      }

      return true;
    });
  }, [customers, searchQuery, statusFilter]);

  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  // Live selected customer for detail drawer
  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerId) return null;
    return customers.find((c) => c.id === selectedCustomerId) || null;
  }, [customers, selectedCustomerId]);

  const selectedInstallations = useMemo(() => {
    if (!selectedCustomer) return [];
    return getCustomerInstallations(selectedCustomer.id);
  }, [selectedCustomer, getCustomerInstallations]);

  const selectedTickets = useMemo(() => {
    if (!selectedCustomer) return [];
    return getCustomerTickets(selectedCustomer.id);
  }, [selectedCustomer, getCustomerTickets]);

  // Status badge helpers
  const renderSystemStatusBadge = (status?: InstallationStatus) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="success" size="sm">Active</Badge>;
      case 'UNDER_MAINTENANCE':
        return <Badge variant="warning" size="sm">Under Maintenance</Badge>;
      case 'PENDING_INSPECTION':
        return <Badge variant="gold" size="sm">Pending Inspection</Badge>;
      case 'INACTIVE':
        return <Badge variant="neutral" size="sm">Inactive</Badge>;
      default:
        return <span className="text-xs text-[#667085]">—</span>;
    }
  };

  const renderInverterStatusBadge = (status: 'ONLINE' | 'OFFLINE' | 'WARNING') => {
    switch (status) {
      case 'ONLINE':
        return <Badge variant="success" size="sm">Online</Badge>;
      case 'WARNING':
        return <Badge variant="warning" size="sm">Warning</Badge>;
      case 'OFFLINE':
        return <Badge variant="danger" size="sm">Offline</Badge>;
    }
  };

  const renderTicketStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'open':
        return <Badge variant="danger" size="sm">Open</Badge>;
      case 'assigned':
        return <Badge variant="neutral" size="sm">Assigned</Badge>;
      case 'in_progress':
        return <Badge variant="gold" size="sm">In Progress</Badge>;
      case 'awaiting_review':
        return <Badge variant="warning" size="sm">Awaiting Review</Badge>;
      case 'resolved':
        return <Badge variant="success" size="sm">Resolved</Badge>;
      case 'closed':
        return <Badge variant="neutral" size="sm">Closed</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{String(status).replace(/_/g, ' ')}</Badge>;
    }
  };

  // Add / Edit Customer handlers
  const handleOpenAddCustomer = () => {
    setEditingCustomer(null);
    setCustomerForm(EMPTY_CUSTOMER_FORM);
    setCustomerErrors({});
    setIsCustomerModalOpen(true);
  };

  const handleOpenEditCustomer = (customer: AdminCustomer) => {
    setEditingCustomer(customer);
    setCustomerForm({
      name: customer.name,
      phoneNumber: customer.phoneNumber,
      email: customer.email,
      street: customer.address.street,
      city: customer.address.city,
      state: customer.address.state,
      postalCode: customer.address.postalCode,
      country: customer.address.country || 'India',
    });
    setCustomerErrors({});
    setIsCustomerModalOpen(true);
  };

  const handleCustomerFieldChange = (field: keyof CustomerFormState, value: string) => {
    setCustomerForm((prev) => ({ ...prev, [field]: value }));
    if (customerErrors[field]) {
      setCustomerErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmitCustomer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const errors: Record<string, string> = {};

    if (!customerForm.name.trim()) {
      errors.name = 'Customer name is required.';
    }
    const phoneRegex = /^[+]?[0-9\s-]{8,16}$/;
    if (!customerForm.phoneNumber.trim()) {
      errors.phoneNumber = 'Phone number is required.';
    } else if (!phoneRegex.test(customerForm.phoneNumber.trim())) {
      errors.phoneNumber = 'Enter a valid phone number (8–16 digits).';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (customerForm.email.trim() && !emailRegex.test(customerForm.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!customerForm.street.trim()) {
      errors.street = 'Street address is required.';
    }
    if (!customerForm.city.trim()) {
      errors.city = 'City is required.';
    }
    if (!customerForm.state.trim()) {
      errors.state = 'State is required.';
    }
    if (!customerForm.postalCode.trim()) {
      errors.postalCode = 'Postal code is required.';
    }

    if (Object.keys(errors).length > 0) {
      setCustomerErrors(errors);
      return;
    }

    const address = {
      street: customerForm.street.trim(),
      city: customerForm.city.trim(),
      state: customerForm.state.trim(),
      postalCode: customerForm.postalCode.trim(),
      country: customerForm.country.trim() || 'India',
    };

    if (editingCustomer) {
      const res = updateCustomer(editingCustomer.id, {
        name: customerForm.name.trim(),
        phoneNumber: customerForm.phoneNumber.trim(),
        email: customerForm.email.trim().toLowerCase(),
        address,
      });
      if (!res.success) {
        setCustomerErrors({ form: res.message });
        return;
      }
      showNotification('success', res.message);
    } else {
      const res = addCustomer({
        name: customerForm.name.trim(),
        phoneNumber: customerForm.phoneNumber.trim(),
        email: customerForm.email.trim().toLowerCase(),
        address,
      });
      if (!res.success) {
        setCustomerErrors({ form: res.message });
        return;
      }
      showNotification('success', res.message);
    }

    setIsCustomerModalOpen(false);
    setEditingCustomer(null);
    setCustomerErrors({});
  };

  // Add / Edit Installation handlers
  const handleOpenAddInstallation = (customer: AdminCustomer) => {
    setInstCustomerId(customer.id);
    setEditingInst(null);
    setInstForm(EMPTY_INSTALLATION_FORM);
    setInstErrors({});
    setIsInstModalOpen(true);
  };

  const handleOpenEditInstallation = (installation: SolarInstallation) => {
    setInstCustomerId(installation.customerId);
    setEditingInst(installation);
    setInstForm({
      systemName: installation.systemName,
      capacityKw: String(installation.capacityKw),
      installationDate: installation.installationDate,
      warrantyExpiryDate: installation.warrantyExpiryDate,
      status: installation.status,
      panelModel: installation.panels.model,
      panelCount: String(installation.panels.count),
      panelCapacityKw: String(installation.panels.totalCapacityKw),
      inverterModel: installation.inverter.model,
      inverterSerialNumber: installation.inverter.serialNumber,
      inverterCapacityKw: String(installation.inverter.capacityKw),
      inverterStatus: installation.inverter.status,
    });
    setInstErrors({});
    setIsInstModalOpen(true);
  };

  const handleInstFieldChange = (field: keyof InstallationFormState, value: string) => {
    setInstForm((prev) => ({ ...prev, [field]: value }));
    if (instErrors[field]) {
      setInstErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmitInstallation = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!instCustomerId) return;

    const owner = customers.find((c) => c.id === instCustomerId);
    if (!owner) return;

    const errors: Record<string, string> = {};
    if (!instForm.systemName.trim()) errors.systemName = 'System name is required.';
    const cap = Number(instForm.capacityKw);
    if (!instForm.capacityKw.trim() || Number.isNaN(cap) || cap <= 0) {
      errors.capacityKw = 'Enter a valid capacity (kW).';
    }
    if (!instForm.installationDate) errors.installationDate = 'Installation date is required.';
    if (!instForm.warrantyExpiryDate) errors.warrantyExpiryDate = 'Warranty expiry is required.';
    if (!instForm.panelModel.trim()) errors.panelModel = 'Panel model is required.';
    const pCount = Number(instForm.panelCount);
    if (!instForm.panelCount.trim() || Number.isNaN(pCount) || pCount <= 0) {
      errors.panelCount = 'Enter panel count.';
    }
    const pCap = Number(instForm.panelCapacityKw);
    if (!instForm.panelCapacityKw.trim() || Number.isNaN(pCap) || pCap <= 0) {
      errors.panelCapacityKw = 'Enter panel capacity (kW).';
    }
    if (!instForm.inverterModel.trim()) errors.inverterModel = 'Inverter model is required.';
    if (!instForm.inverterSerialNumber.trim()) {
      errors.inverterSerialNumber = 'Serial number is required.';
    }
    const iCap = Number(instForm.inverterCapacityKw);
    if (!instForm.inverterCapacityKw.trim() || Number.isNaN(iCap) || iCap <= 0) {
      errors.inverterCapacityKw = 'Enter inverter capacity (kW).';
    }

    if (Object.keys(errors).length > 0) {
      setInstErrors(errors);
      return;
    }

    const payload = {
      systemName: instForm.systemName.trim(),
      capacityKw: cap,
      installationDate: instForm.installationDate,
      warrantyExpiryDate: instForm.warrantyExpiryDate,
      status: instForm.status,
      address: editingInst?.address || owner.address,
      panels: {
        model: instForm.panelModel.trim(),
        count: Math.round(pCount),
        totalCapacityKw: pCap,
      },
      inverter: {
        model: instForm.inverterModel.trim(),
        serialNumber: instForm.inverterSerialNumber.trim(),
        capacityKw: iCap,
        status: instForm.inverterStatus,
      },
    };

    if (editingInst) {
      const res = updateInstallation(editingInst.id, payload);
      if (res.success) {
        showNotification('success', res.message);
      }
    } else {
      const res = addInstallation(instCustomerId, payload);
      if (res.success) {
        showNotification('success', res.message);
      }
    }

    setIsInstModalOpen(false);
    setEditingInst(null);
    setInstErrors({});
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={cn(
            'p-3.5 rounded-xl border flex items-center justify-between text-xs',
            feedback.type === 'success'
              ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
              : 'bg-[#EFF8FF] border-[#BAE6FD] text-[#0369A1]'
          )}
        >
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-75 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <PageHeader
        title="Customers"
        description="Manage customers and their solar installations."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAddCustomer}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Customer
          </Button>
        }
      />

      {/* Search & System Status Filter */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, email, city, or address..."
                aria-label="Search customers"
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

            <div className="w-full sm:w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | InstallationStatus)}
                aria-label="Filter by system status"
                className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
              >
                <option value="all">All System Statuses</option>
                {INSTALLATION_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <span className="text-xs text-[#667085] whitespace-nowrap">
              Showing <strong className="text-[#001735]">{filteredCustomers.length}</strong> of{' '}
              {customers.length} customers
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C48E28] hover:text-[#001735] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Customer List (Mobile Cards + Desktop Table) */}
      <Card>
        {filteredCustomers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Customers Found"
              description={
                hasActiveFilters
                  ? 'No customers match your current search or system status filter.'
                  : 'No customer records exist yet.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Clear Filters
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleOpenAddCustomer}
                    icon={<Plus className="w-4 h-4" />}
                  >
                    Add First Customer
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile / Small Tablet Card List */}
            <div className="md:hidden divide-y divide-[#F0F2F5]">
              {filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  onClick={() => setSelectedCustomerId(customer.id)}
                  className="p-4 space-y-3 hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#001735] truncate">
                        {customer.name}
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5 truncate">
                        {customer.address.city}
                      </p>
                    </div>
                    <div className="shrink-0">{renderSystemStatusBadge(customer.systemStatus)}</div>
                  </div>

                  <div className="space-y-1 text-xs text-[#475467]">
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                      <span>{customer.phoneNumber}</span>
                    </div>
                    {customer.email && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                        <span className="truncate">{customer.email}</span>
                      </div>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3 text-[11px] text-[#667085]">
                      <span className="font-semibold text-[#001735]">
                        {customer.totalCapacityKw || 0} kW
                      </span>
                      <span>
                        {customer.totalTickets} tickets ({customer.openTicketsCount} open)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditCustomer(customer)}
                        className="h-8 px-2.5 text-xs"
                        icon={<Edit2 className="w-3 h-3" />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedCustomerId(customer.id)}
                        className="h-8 px-2.5 text-xs"
                      >
                        View
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#EAECF0] text-xs font-semibold text-[#667085]">
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Phone</th>
                    <th className="py-3.5 px-3">Email</th>
                    <th className="py-3.5 px-3">City</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Capacity</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">System Status</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Total Tickets</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Open</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Last Service</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5] text-[13px] text-[#001735]">
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      onClick={() => setSelectedCustomerId(customer.id)}
                      className="hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 font-semibold text-[#001735] group-hover:text-[#C48E28] transition-colors whitespace-nowrap">
                        {customer.name}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#475467] whitespace-nowrap">
                        {customer.phoneNumber}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#667085] max-w-[170px] truncate">
                        {customer.email || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#475467] whitespace-nowrap">
                        {customer.address.city}
                      </td>
                      <td className="py-3.5 px-3 text-xs font-semibold text-[#001735] whitespace-nowrap">
                        {customer.totalCapacityKw ? `${customer.totalCapacityKw} kW` : '—'}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {renderSystemStatusBadge(customer.systemStatus)}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#001735] font-medium whitespace-nowrap">
                        {customer.totalTickets}
                      </td>
                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        {customer.openTicketsCount > 0 ? (
                          <span className="font-semibold text-[#B45309]">
                            {customer.openTicketsCount}
                          </span>
                        ) : (
                          <span className="text-[#667085]">0</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#667085] whitespace-nowrap">
                        {customer.lastServiceDate ? formatDate(customer.lastServiceDate) : '—'}
                      </td>
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCustomer(customer)}
                            className="p-1.5 text-[#667085] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-lg transition-colors cursor-pointer"
                            title="Edit customer"
                            aria-label={`Edit ${customer.name}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedCustomerId(customer.id)}
                            className="h-8 px-2.5 text-xs"
                            icon={<Eye className="w-3.5 h-3.5" />}
                          >
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {/* Customer Details Drawer */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-[#001126]/45 backdrop-blur-[2px] flex justify-end"
          onClick={() => setSelectedCustomerId(null)}
        >
          <div
            className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#EAECF0] bg-[#001735] text-white flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base font-bold text-white truncate">
                    {selectedCustomer.name}
                  </h2>
                  <Badge variant="gold" size="sm">
                    {selectedCustomer.id}
                  </Badge>
                </div>
                <p className="text-xs text-[#98A2B3] mt-0.5 truncate">
                  {formatCustomerAddress(selectedCustomer.address)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Customer Information */}
              <div className="bg-[#F5F6F8] rounded-2xl p-4 border border-[#EAECF0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#001735]">
                    Customer Information
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEditCustomer(selectedCustomer)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C48E28] hover:text-[#001735] cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> Edit Customer
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#667085] text-[11px] block">Phone</span>
                    <span className="font-medium text-[#001735] flex items-center gap-1.5 mt-0.5">
                      <Phone className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {selectedCustomer.phoneNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#667085] text-[11px] block">Email</span>
                    <span className="font-medium text-[#001735] flex items-center gap-1.5 mt-0.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                      <span className="truncate">{selectedCustomer.email || '—'}</span>
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[#667085] text-[11px] block">Address</span>
                    <span className="text-[#001735] flex items-start gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#DDA746] shrink-0 mt-0.5" />
                      <span>{formatCustomerAddress(selectedCustomer.address)}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Prototype Login Details */}
              <DemoLoginDetailsCard
                key={selectedCustomer.id}
                loginDetails={selectedCustomer.demoLogin}
                entityLabel="customer"
                onSave={(details) => {
                  const res = updateCustomer(selectedCustomer.id, { demoLogin: details });
                  if (res.success) {
                    showNotification(
                      'success',
                      details
                        ? `Demo login details saved for ${selectedCustomer.name}.`
                        : `Demo login details cleared for ${selectedCustomer.name}.`
                    );
                  }
                }}
              />

              {/* Solar Installations */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-[#DDA746]" />
                    Solar Installations ({selectedInstallations.length})
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenAddInstallation(selectedCustomer)}
                    className="h-8 px-2.5 text-xs"
                    icon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Installation
                  </Button>
                </div>

                {selectedInstallations.length === 0 ? (
                  <div className="p-5 rounded-2xl border border-dashed border-[#EAECF0] bg-[#F5F6F8] text-center text-xs text-[#667085]">
                    No solar installations linked to this customer yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedInstallations.map((inst) => (
                      <div
                        key={inst.id}
                        className="p-4 rounded-2xl border border-[#EAECF0] bg-white space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-[#001735] truncate">
                              {inst.systemName}
                            </h4>
                            <p className="text-xs text-[#667085] mt-0.5 flex items-center gap-3 flex-wrap">
                              <span className="inline-flex items-center gap-1 font-medium text-[#001735]">
                                <Zap className="w-3.5 h-3.5 text-[#DDA746]" />
                                {inst.capacityKw} kW
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                Installed {formatDate(inst.installationDate)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3" />
                                Warranty till {formatDate(inst.warrantyExpiryDate)}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {renderSystemStatusBadge(inst.status)}
                            <button
                              type="button"
                              onClick={() => handleOpenEditInstallation(inst)}
                              className="p-1.5 text-[#667085] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-lg cursor-pointer"
                              title="Edit installation"
                              aria-label={`Edit ${inst.systemName}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F0F2F5] text-xs">
                          <div className="p-3 rounded-xl bg-[#F5F6F8] space-y-1">
                            <span className="text-[11px] font-semibold text-[#001735] flex items-center gap-1.5">
                              <Sun className="w-3.5 h-3.5 text-[#DDA746]" />
                              Solar Panels
                            </span>
                            <p className="text-[#475467] font-medium">{inst.panels.model}</p>
                            <p className="text-[11px] text-[#667085]">
                              {inst.panels.count} panels • {inst.panels.totalCapacityKw} kW total
                            </p>
                          </div>

                          <div className="p-3 rounded-xl bg-[#F5F6F8] space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#001735] flex items-center gap-1.5">
                                <Cpu className="w-3.5 h-3.5 text-[#DDA746]" />
                                Inverter
                              </span>
                              {renderInverterStatusBadge(inst.inverter.status)}
                            </div>
                            <p className="text-[#475467] font-medium">{inst.inverter.model}</p>
                            <p className="text-[11px] text-[#667085]">
                              S/N: {inst.inverter.serialNumber} • {inst.inverter.capacityKw} kW
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Service History */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                    <TicketIcon className="w-4 h-4 text-[#DDA746]" />
                    Service History ({selectedTickets.length})
                  </span>
                  <span className="text-[11px] text-[#667085]">
                    {selectedCustomer.openTicketsCount} open
                  </span>
                </div>

                {selectedTickets.length === 0 ? (
                  <div className="p-5 rounded-2xl border border-dashed border-[#EAECF0] bg-[#F5F6F8] text-center text-xs text-[#667085]">
                    No service tickets recorded for this customer.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        onClick={() => {
                          setSelectedCustomerId(null);
                          navigate(`/admin/tickets?ticket=${encodeURIComponent(ticket.ticketNumber)}`);
                        }}
                        className="p-3.5 rounded-xl border border-[#EAECF0] bg-white hover:border-[#DDA746] transition-colors cursor-pointer group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-[#001735] group-hover:text-[#C48E28]">
                                {ticket.ticketNumber}
                              </span>
                              {ticket.category && (
                                <span className="text-[11px] text-[#667085]">
                                  {ticket.category}
                                </span>
                              )}
                              <span className="text-[11px] text-[#667085] capitalize">
                                • {ticket.priority}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-[#001735] mt-1 line-clamp-1">
                              {ticket.issue || ticket.title}
                            </p>
                            <p className="text-[11px] text-[#667085] mt-0.5">
                              {formatDate(ticket.createdAt)} •{' '}
                              {ticket.assignedTechnician || 'Unassigned'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {renderTicketStatusBadge(ticket.status)}
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#98A2B3] group-hover:text-[#001735]" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FB] flex items-center justify-end shrink-0">
              <Button variant="outline" size="sm" onClick={() => setSelectedCustomerId(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={isCustomerModalOpen}
        onClose={() => {
          setIsCustomerModalOpen(false);
          setEditingCustomer(null);
          setCustomerErrors({});
        }}
        title={editingCustomer ? `Edit Customer — ${editingCustomer.name}` : 'Add Customer'}
        description={
          editingCustomer
            ? 'Update customer contact and service address details'
            : 'Add a new customer profile to SP Solar operations'
        }
        maxWidth="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsCustomerModalOpen(false);
                setEditingCustomer(null);
                setCustomerErrors({});
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => handleSubmitCustomer()}>
              {editingCustomer ? 'Save Changes' : 'Add Customer'}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitCustomer} className="space-y-3.5 text-xs" noValidate>
          {customerErrors.form && (
            <div className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECACA] text-[#B91C1C] font-medium">
              {customerErrors.form}
            </div>
          )}

          <Input
            label="Full Name"
            value={customerForm.name}
            onChange={(e) => handleCustomerFieldChange('name', e.target.value)}
            placeholder="e.g. Rajesh Kumar"
            error={customerErrors.name}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone Number"
              value={customerForm.phoneNumber}
              onChange={(e) => handleCustomerFieldChange('phoneNumber', e.target.value)}
              placeholder="+91 98450 00000"
              error={customerErrors.phoneNumber}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={customerForm.email}
              onChange={(e) => handleCustomerFieldChange('email', e.target.value)}
              placeholder="name@example.in"
              error={customerErrors.email}
            />
          </div>

          <Input
            label="Street Address"
            value={customerForm.street}
            onChange={(e) => handleCustomerFieldChange('street', e.target.value)}
            placeholder="Plot 14, Banjara Hills Road No. 3"
            error={customerErrors.street}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="City"
              value={customerForm.city}
              onChange={(e) => handleCustomerFieldChange('city', e.target.value)}
              error={customerErrors.city}
              required
            />
            <Input
              label="State"
              value={customerForm.state}
              onChange={(e) => handleCustomerFieldChange('state', e.target.value)}
              error={customerErrors.state}
              required
            />
            <Input
              label="Postal Code"
              value={customerForm.postalCode}
              onChange={(e) => handleCustomerFieldChange('postalCode', e.target.value)}
              placeholder="500034"
              error={customerErrors.postalCode}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Add / Edit Solar Installation Modal */}
      <Modal
        isOpen={isInstModalOpen}
        onClose={() => {
          setIsInstModalOpen(false);
          setEditingInst(null);
          setInstErrors({});
        }}
        title={editingInst ? `Edit Installation — ${editingInst.systemName}` : 'Add Solar Installation'}
        description="Configure system capacity, panels, inverter, and warranty dates"
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsInstModalOpen(false);
                setEditingInst(null);
                setInstErrors({});
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => handleSubmitInstallation()}>
              {editingInst ? 'Save Installation' : 'Add Installation'}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitInstallation} className="space-y-4 text-xs" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="System Name"
                value={instForm.systemName}
                onChange={(e) => handleInstFieldChange('systemName', e.target.value)}
                placeholder="e.g. Rooftop Main Array"
                error={instErrors.systemName}
                required
              />
            </div>
            <Input
              label="Capacity (kW)"
              type="number"
              min="1"
              value={instForm.capacityKw}
              onChange={(e) => handleInstFieldChange('capacityKw', e.target.value)}
              placeholder="10"
              error={instErrors.capacityKw}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Installation Date"
              type="date"
              value={instForm.installationDate}
              onChange={(e) => handleInstFieldChange('installationDate', e.target.value)}
              error={instErrors.installationDate}
              required
            />
            <Input
              label="Warranty Expiry"
              type="date"
              value={instForm.warrantyExpiryDate}
              onChange={(e) => handleInstFieldChange('warrantyExpiryDate', e.target.value)}
              error={instErrors.warrantyExpiryDate}
              required
            />
            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Installation Status
              </label>
              <select
                value={instForm.status}
                onChange={(e) =>
                  handleInstFieldChange('status', e.target.value as InstallationStatus)
                }
                className="w-full h-[42px] px-3 text-sm bg-white border border-[#E4E7EC] rounded-lg text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              >
                {INSTALLATION_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#F0F2F5] space-y-3">
            <span className="text-xs font-semibold text-[#001735] block">Solar Panels</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Panel Model"
                value={instForm.panelModel}
                onChange={(e) => handleInstFieldChange('panelModel', e.target.value)}
                placeholder="Waaree 540W"
                error={instErrors.panelModel}
                required
              />
              <Input
                label="Panel Count"
                type="number"
                min="1"
                value={instForm.panelCount}
                onChange={(e) => handleInstFieldChange('panelCount', e.target.value)}
                placeholder="20"
                error={instErrors.panelCount}
                required
              />
              <Input
                label="Total Panel kW"
                type="number"
                min="0.1"
                step="0.1"
                value={instForm.panelCapacityKw}
                onChange={(e) => handleInstFieldChange('panelCapacityKw', e.target.value)}
                placeholder="10.8"
                error={instErrors.panelCapacityKw}
                required
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#F0F2F5] space-y-3">
            <span className="text-xs font-semibold text-[#001735] block">Inverter</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Inverter Model"
                value={instForm.inverterModel}
                onChange={(e) => handleInstFieldChange('inverterModel', e.target.value)}
                placeholder="Growatt MID 10KTL3-X"
                error={instErrors.inverterModel}
                required
              />
              <Input
                label="Serial Number"
                value={instForm.inverterSerialNumber}
                onChange={(e) => handleInstFieldChange('inverterSerialNumber', e.target.value)}
                placeholder="GRW-2025-10001"
                error={instErrors.inverterSerialNumber}
                required
              />
              <Input
                label="Inverter Capacity (kW)"
                type="number"
                min="0.1"
                step="0.1"
                value={instForm.inverterCapacityKw}
                onChange={(e) => handleInstFieldChange('inverterCapacityKw', e.target.value)}
                placeholder="10"
                error={instErrors.inverterCapacityKw}
                required
              />
              <div>
                <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                  Inverter Status
                </label>
                <select
                  value={instForm.inverterStatus}
                  onChange={(e) =>
                    handleInstFieldChange(
                      'inverterStatus',
                      e.target.value as 'ONLINE' | 'OFFLINE' | 'WARNING'
                    )
                  }
                  className="w-full h-[42px] px-3 text-sm bg-white border border-[#E4E7EC] rounded-lg text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
                >
                  {INVERTER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
