import React, { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  Plus,
  Eye,
  UserCheck,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  Zap,
  User,
  Shield,
  X,
  FileCheck,
  AlertTriangle,
  ZoomIn,
  ArrowUpDown,
  Lock,
  Star,
  PlusCircle,
  History,
  Building2,
  Mail,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { useTickets } from '../../context/useTickets';
import { useCustomers } from '../../context/useCustomers';
import type {
  Ticket,
  TicketStatus,
  TicketPriority,
  TicketCategory,
  TicketImageStage,
} from '../../types';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const IMAGE_STAGE_LABELS: Record<TicketImageStage, string> = {
  CUSTOMER_ISSUE: 'Customer Issue',
  BEFORE_REPAIR: 'Before Repair',
  AFTER_REPAIR: 'After Repair',
};

export const AdminTicketsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    tickets,
    technicians,
    assignTechnician,
    approveAndResolve,
    requestFurtherWork,
    closeTicket,
    addTicketUpdate,
    addTicket,
  } = useTickets();
  const { getCustomerById } = useCustomers();

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTechnician, setSelectedTechnician] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'id_desc' | 'id_asc'>('date_desc');

  // UI state for modals and side drawer (ID-based so drawer always reflects live state)
  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);
  const [closeConfirmTicket, setCloseConfirmTicket] = useState<Ticket | null>(null);
  const [adminUpdateText, setAdminUpdateText] = useState('');
  const [assignModalTicket, setAssignModalTicket] = useState<Ticket | null>(null);
  const [selectedTechForAssign, setSelectedTechForAssign] = useState<string>('');
  const [reviewModalTicket, setReviewModalTicket] = useState<Ticket | null>(null);
  const [revisionReason, setRevisionReason] = useState('');
  const [isRevisionMode, setIsRevisionMode] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isAddTicketOpen, setIsAddTicketOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  const deepLinkParam = searchParams.get('ticket');

  const drawerTicket = useMemo(() => {
    const key = drawerTicketId || deepLinkParam;
    if (!key) return null;
    return (
      tickets.find(
        (t) => t.id === key || t.ticketNumber.toLowerCase() === key.toLowerCase()
      ) || null
    );
  }, [tickets, drawerTicketId, deepLinkParam]);

  const setDrawerTicket = (ticket: Ticket | null) => {
    setDrawerTicketId(ticket ? ticket.id : null);
    setAdminUpdateText('');
    if (!ticket && searchParams.has('ticket')) {
      const next = new URLSearchParams(searchParams);
      next.delete('ticket');
      setSearchParams(next, { replace: true });
    }
  };

  // Linked customer record for the currently open ticket
  const linkedCustomer = useMemo(() => {
    if (!drawerTicket?.customerId) return undefined;
    return getCustomerById(drawerTicket.customerId);
  }, [drawerTicket, getCustomerById]);

  // New ticket form state
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newIssue, setNewIssue] = useState('');
  const [newCategory, setNewCategory] = useState<TicketCategory>('Solar Panel');
  const [newPriority, setNewPriority] = useState<TicketPriority>('medium');
  const [newCapacity, setNewCapacity] = useState('10');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Show temporary banner feedback
  const showFeedback = (type: 'success' | 'info', text: string) => {
    setFeedbackMessage({ type, text });
    setTimeout(() => {
      setFeedbackMessage(null);
    }, 4500);
  };

  // Filter tickets dynamically
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // Search matching Ticket ID, Customer Name, Phone, Issue, or Description
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = ticket.ticketNumber.toLowerCase().includes(q);
        const matchesCustomer = ticket.customerName.toLowerCase().includes(q);
        const matchesPhone = ticket.customerPhone.toLowerCase().includes(q);
        const matchesIssue = (ticket.issue || ticket.title).toLowerCase().includes(q);
        const matchesDesc = (ticket.description || '').toLowerCase().includes(q);
        if (!matchesId && !matchesCustomer && !matchesPhone && !matchesIssue && !matchesDesc) {
          return false;
        }
      }

      // Status filter
      if (selectedStatus !== 'all' && ticket.status !== selectedStatus) {
        return false;
      }

      // Priority filter
      if (selectedPriority !== 'all' && ticket.priority !== selectedPriority) {
        return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && ticket.category !== selectedCategory) {
        return false;
      }

      // Technician filter
      if (selectedTechnician !== 'all') {
        if (selectedTechnician === 'unassigned') {
          if (ticket.assignedTechnician && ticket.assignedTechnician !== 'Unassigned') {
            return false;
          }
        } else if (ticket.assignedTechnician !== selectedTechnician) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'date_asc') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'id_desc') {
        return b.ticketNumber.localeCompare(a.ticketNumber);
      }
      if (sortBy === 'id_asc') {
        return a.ticketNumber.localeCompare(b.ticketNumber);
      }
      return 0;
    });
  }, [tickets, searchQuery, selectedStatus, selectedPriority, selectedCategory, selectedTechnician, sortBy]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedStatus !== 'all' ||
    selectedPriority !== 'all' ||
    selectedCategory !== 'all' ||
    selectedTechnician !== 'all' ||
    sortBy !== 'date_desc';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedStatus('all');
    setSelectedPriority('all');
    setSelectedCategory('all');
    setSelectedTechnician('all');
    setSortBy('date_desc');
  };

  // Status badge styling helper (covers all 6 lifecycle statuses)
  const renderStatusBadge = (status: TicketStatus) => {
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

  // Priority badge helper
  const renderPriorityBadge = (priority: TicketPriority) => {
    switch (priority) {
      case 'urgent':
        return <span className="text-xs font-semibold text-[#B91C1C]">Urgent</span>;
      case 'high':
        return <span className="text-xs font-semibold text-[#B45309]">High</span>;
      case 'medium':
        return <span className="text-xs font-medium text-[#001735]">Medium</span>;
      case 'low':
        return <span className="text-xs font-medium text-[#667085]">Low</span>;
      default:
        return <span className="text-xs text-[#667085] capitalize">{priority}</span>;
    }
  };

  // Category badge helper
  const renderCategoryBadge = (category?: TicketCategory) => {
    if (!category) return null;
    return (
      <span className="inline-block text-[11px] font-medium text-[#475467] px-2 py-0.5 bg-[#F5F6F8] rounded-full border border-[#EAECF0] whitespace-nowrap">
        {category}
      </span>
    );
  };

  // Confirm technician assignment (disallowed for resolved/closed tickets)
  const handleConfirmAssignment = () => {
    if (!assignModalTicket || !selectedTechForAssign) return;
    if (assignModalTicket.status === 'resolved' || assignModalTicket.status === 'closed') {
      showFeedback('info', 'Resolved or closed tickets cannot be reassigned.');
      setAssignModalTicket(null);
      setSelectedTechForAssign('');
      return;
    }
    const result = assignTechnician(assignModalTicket.id, selectedTechForAssign);
    if (result.success) {
      showFeedback('success', result.message);
    }
    setAssignModalTicket(null);
    setSelectedTechForAssign('');
  };

  // Confirm approve & resolve
  const handleApproveRepair = (ticketId: string) => {
    const result = approveAndResolve(ticketId);
    if (result.success) {
      showFeedback('success', result.message);
    }
    setReviewModalTicket(null);
  };

  // Confirm request further work
  const handleRequestRevision = (ticketId: string) => {
    if (!revisionReason.trim()) return;
    const result = requestFurtherWork(ticketId, revisionReason);
    if (result.success) {
      showFeedback('info', result.message);
    }
    setReviewModalTicket(null);
    setRevisionReason('');
    setIsRevisionMode(false);
  };

  // Close a resolved ticket
  const handleConfirmCloseTicket = () => {
    if (!closeConfirmTicket) return;
    if (closeConfirmTicket.status !== 'resolved') {
      setCloseConfirmTicket(null);
      return;
    }
    const result = closeTicket(closeConfirmTicket.id);
    if (result.success) {
      showFeedback('success', result.message);
    }
    setCloseConfirmTicket(null);
  };

  // Append Admin status update
  const handleAddAdminUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerTicket || !adminUpdateText.trim()) return;
    const result = addTicketUpdate(drawerTicket.id, {
      title: 'Admin Update',
      message: adminUpdateText.trim(),
    });
    if (result.success) {
      showFeedback('success', result.message);
      setAdminUpdateText('');
    }
  };

  // Submit manual new ticket with validation
  const handleCreateTicketSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const errors: Record<string, string> = {};
    if (!newCustomerName.trim()) {
      errors.customerName = 'Customer name is required.';
    }
    if (!newCustomerPhone.trim()) {
      errors.customerPhone = 'Contact phone number is required.';
    }
    const parsedCapacity = Number(newCapacity);
    if (!newCapacity.trim() || Number.isNaN(parsedCapacity) || parsedCapacity <= 0) {
      errors.capacity = 'Enter a valid system capacity (kW).';
    }
    if (!newIssue.trim()) {
      errors.issue = 'Issue description is required.';
    }
    if (!newAddress.trim()) {
      errors.address = 'Service address is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const result = addTicket({
      customerName: newCustomerName.trim(),
      customerPhone: newCustomerPhone.trim(),
      address: newAddress.trim(),
      issue: newIssue.trim(),
      title: newIssue.trim(),
      category: newCategory,
      priority: newPriority,
      systemCapacityKw: parsedCapacity,
    });
    if (result.success) {
      showFeedback('success', result.message);
      setIsAddTicketOpen(false);
      setFormErrors({});
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewAddress('');
      setNewIssue('');
      setNewCategory('Solar Panel');
      setNewPriority('medium');
      setNewCapacity('10');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header with Compact Search & Optional Add Ticket */}
      <PageHeader
        title="Customer Tickets"
        description="View and manage all customer service tickets"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddTicketOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Ticket
          </Button>
        }
      />

      {/* Dynamic Feedback Banner */}
      {feedbackMessage && (
        <div
          className={cn(
            'p-3.5 rounded-xl border flex items-center justify-between text-xs animate-in fade-in duration-200',
            feedbackMessage.type === 'success'
              ? 'bg-[#ECFDF3] border-[#A6F4C5] text-[#027A48]'
              : 'bg-[#F0F9FF] border-[#B9E6FE] text-[#026AA2]'
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="p-1 hover:opacity-70 text-current"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Focused Filter Bar (Search, Status, Priority, Technician, Sort) */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 shadow-[0_2px_12px_rgba(0,23,53,0.045)] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          {/* Search Field */}
          <div className="sm:col-span-2 lg:col-span-3 relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket, customer, phone..."
              className="w-full h-9 bg-[#F5F6F8] hover:bg-white focus:bg-white text-xs text-[#001735] placeholder:text-[#98A2B3] pl-9 pr-8 rounded-xl border border-[#EAECF0] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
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

          {/* Status Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label="Filter by status"
              className="w-full h-9 bg-[#F5F6F8] hover:bg-white focus:bg-white text-xs text-[#001735] px-3 rounded-xl border border-[#EAECF0] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="awaiting_review">Awaiting Review</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full h-9 bg-[#F5F6F8] hover:bg-white focus:bg-white text-xs text-[#001735] px-3 rounded-xl border border-[#EAECF0] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Categories</option>
              <option value="Solar Panel">Solar Panel</option>
              <option value="Inverter">Inverter</option>
              <option value="Battery">Battery</option>
              <option value="Monitoring System">Monitoring System</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="lg:col-span-1">
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              aria-label="Filter by priority"
              className="w-full h-9 bg-[#F5F6F8] hover:bg-white focus:bg-white text-xs text-[#001735] px-2 rounded-xl border border-[#EAECF0] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">Priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Technician Filter */}
          <div className="lg:col-span-2">
            <select
              value={selectedTechnician}
              onChange={(e) => setSelectedTechnician(e.target.value)}
              aria-label="Filter by technician"
              className="w-full h-9 bg-[#F5F6F8] hover:bg-white focus:bg-white text-xs text-[#001735] px-3 rounded-xl border border-[#EAECF0] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Technicians</option>
              <option value="unassigned">Unassigned Only</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name} ({t.activeTicketsCount})
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="lg:col-span-2 relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort tickets"
              className="w-full h-9 appearance-none bg-[#F5F6F8] hover:bg-white focus:bg-white text-xs text-[#001735] pl-3 pr-8 rounded-xl border border-[#EAECF0] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="id_desc">Ticket ID (Z-A)</option>
              <option value="id_asc">Ticket ID (A-Z)</option>
            </select>
            <ArrowUpDown className="w-3.5 h-3.5 text-[#667085] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Filter results info row & Clear Filters */}
        <div className="flex items-center justify-between text-xs text-[#667085] pt-2 border-t border-[#F0F2F5]">
          <span>
            Showing <strong className="text-[#001735]">{filteredTickets.length}</strong> of{' '}
            {tickets.length} tickets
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
      </div>

      {/* 3. Ticket Management Table */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] overflow-hidden shadow-[0_2px_12px_rgba(0,23,53,0.045)]">
        {filteredTickets.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[#F7F8FA] border border-[#E4E7EC] flex items-center justify-center text-[#98A2B3] mx-auto mb-3">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#172033]">No tickets found</h3>
            <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
              No service tickets match your active filter criteria. Try adjusting your search term or status filter.
            </p>
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={handleResetFilters}
                icon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Clear all filters
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile / Small Tablet Card List */}
            <div className="md:hidden divide-y divide-[#F0F2F5]">
              {filteredTickets.map((ticket) => {
                const isUnassigned =
                  !ticket.assignedTechnician || ticket.assignedTechnician === 'Unassigned';

                return (
                  <div
                    key={ticket.id}
                    onClick={() => setDrawerTicket(ticket)}
                    className="p-4 space-y-3 hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#001735]">
                            {ticket.ticketNumber}
                          </span>
                          {renderPriorityBadge(ticket.priority)}
                        </div>
                        <p className="text-sm font-semibold text-[#001735] mt-1 line-clamp-1">
                          {ticket.issue || ticket.title}
                        </p>
                        <p className="text-xs text-[#667085] mt-0.5 truncate">
                          {ticket.customerName} • {formatDate(ticket.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0">{renderStatusBadge(ticket.status)}</div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {isUnassigned ? (
                          <span className="inline-flex items-center text-[11px] font-semibold text-[#B91C1C] bg-[#FEF3F2] px-2.5 py-0.5 rounded-full border border-[#FECACA]">
                            Unassigned
                          </span>
                        ) : (
                          <span className="text-xs text-[#475467] truncate">
                            {ticket.assignedTechnician}
                          </span>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {ticket.status === 'awaiting_review' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewModalTicket(ticket);
                              setIsRevisionMode(false);
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[#FFF8EB] hover:bg-[#FEE4A6] text-[#9A6B16] border border-[#F2C66D]/70 transition-colors cursor-pointer"
                          >
                            Review
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setAssignModalTicket(ticket);
                            setSelectedTechForAssign(
                              ticket.assignedTechnician && ticket.assignedTechnician !== 'Unassigned'
                                ? ticket.assignedTechnician
                                : ''
                            );
                          }}
                          className={cn(
                            'px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer',
                            isUnassigned
                              ? 'bg-[#F2C66D] hover:bg-[#DDA746] text-[#001735] border-[#F2C66D]'
                              : 'bg-white hover:bg-[#F5F6F8] text-[#001735] border-[#EAECF0]'
                          )}
                        >
                          {isUnassigned ? 'Assign' : 'Reassign'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-[#EAECF0] text-xs font-semibold text-[#667085]">
                    <th className="py-3.5 px-4 whitespace-nowrap">Ticket ID</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Issue</th>
                    <th className="py-3.5 px-3">Priority</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Assigned Technician</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5]">
                {filteredTickets.map((ticket) => {
                  const isUnassigned =
                    !ticket.assignedTechnician || ticket.assignedTechnician === 'Unassigned';

                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => setDrawerTicket(ticket)}
                      className="hover:bg-[#F7F8FA]/90 transition-colors cursor-pointer group"
                    >
                      {/* Ticket ID */}
                      <td className="py-3 px-4 font-bold text-[#001735] group-hover:text-[#DDA746] transition-colors whitespace-nowrap">
                        {ticket.ticketNumber}
                      </td>

                      {/* Customer */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#172033] line-clamp-1">
                          {ticket.customerName}
                        </div>
                        <div className="text-[11px] text-[#667085] truncate">
                          {ticket.customerPhone}
                        </div>
                      </td>

                      {/* Issue & Category */}
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#172033] line-clamp-1">
                          {ticket.issue || ticket.title}
                        </div>
                        <div className="mt-0.5">
                          {renderCategoryBadge(ticket.category)}
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderPriorityBadge(ticket.priority)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderStatusBadge(ticket.status)}
                      </td>

                      {/* Assigned Technician */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isUnassigned ? (
                          <span className="inline-flex items-center text-[11px] font-semibold text-[#B91C1C] bg-[#FEF3F2] px-2.5 py-0.5 rounded-full border border-[#FECACA]">
                            Unassigned
                          </span>
                        ) : (
                          <div className="flex items-center gap-2 font-medium text-[#001735]">
                            <div className="w-6 h-6 rounded-full bg-[#001735] text-[#F2C66D] font-bold text-[10px] flex items-center justify-center shrink-0">
                              {ticket.assignedTechnician?.charAt(0)}
                            </div>
                            <span>{ticket.assignedTechnician}</span>
                          </div>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 text-[#667085] whitespace-nowrap">
                        {formatDate(ticket.createdAt)}
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Review Action button for Awaiting Review tickets */}
                          {ticket.status === 'awaiting_review' && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewModalTicket(ticket);
                                setIsRevisionMode(false);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[#FFF8EB] hover:bg-[#FEE4A6] text-[#9A6B16] border border-[#F2C66D]/70 transition-colors cursor-pointer"
                              title="Review technician evidence and approve"
                            >
                              Review
                            </button>
                          )}

                          {/* Quick Assign / Reassign button */}
                          <button
                            type="button"
                            onClick={() => {
                              setAssignModalTicket(ticket);
                              setSelectedTechForAssign(
                                ticket.assignedTechnician && ticket.assignedTechnician !== 'Unassigned'
                                  ? ticket.assignedTechnician
                                  : ''
                              );
                            }}
                            className={cn(
                              'px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer',
                              isUnassigned
                                ? 'bg-[#F2C66D] hover:bg-[#DDA746] text-[#001735] border-[#F2C66D]'
                                : 'bg-white hover:bg-[#F5F6F8] text-[#001735] border-[#EAECF0]'
                            )}
                            title={isUnassigned ? 'Assign a technician' : 'Reassign technician'}
                          >
                            {isUnassigned ? 'Assign' : 'Reassign'}
                          </button>

                          {/* View Detail button */}
                          <button
                            type="button"
                            onClick={() => setDrawerTicket(ticket)}
                            className="p-1.5 text-[#667085] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-lg transition-colors cursor-pointer"
                            title="Inspect full ticket details"
                            aria-label={`View ${ticket.ticketNumber}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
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
      </div>

      {/* 4. Ticket Details Side Drawer (Desktop Drawer / Mobile Full Screen) */}
      {drawerTicket && (
        <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-150">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[#001126]/60 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerTicket(null)}
          />

          {/* Drawer Surface */}
          <div className="relative w-full max-w-xl h-full bg-white shadow-2xl z-10 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#E4E7EC] sticky top-0 bg-white z-20 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base text-[#001735]">
                    {drawerTicket.ticketNumber}
                  </span>
                  {renderStatusBadge(drawerTicket.status)}
                  {renderCategoryBadge(drawerTicket.category)}
                </div>
                <p className="text-xs text-[#667085] mt-0.5">
                  Raised on {formatDate(drawerTicket.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDrawerTicket(null)}
                className="p-2 text-[#667085] hover:text-[#172033] hover:bg-[#F7F8FA] rounded-lg transition-colors"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body Content */}
            <div className="p-6 space-y-6 flex-1">
              {/* Problem Overview Banner */}
              <div className="p-4 bg-[#F7F8FA] rounded-xl border border-[#E4E7EC] space-y-1.5">
                <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                  Issue Summary
                </span>
                <h3 className="font-bold text-sm text-[#172033]">
                  {drawerTicket.issue || drawerTicket.title}
                </h3>
                {drawerTicket.description && (
                  <p className="text-xs text-[#667085] leading-relaxed pt-1">
                    {drawerTicket.description}
                  </p>
                )}
              </div>

              {/* Customer & Installation Card */}
              <div className="rounded-xl border border-[#EAECF0] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#DDA746]" />
                    Customer & Installation
                  </h4>
                  {linkedCustomer && (
                    <Link
                      to="/admin/customers"
                      className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] inline-flex items-center gap-1"
                    >
                      <Building2 className="w-3 h-3" /> Customers
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[#667085]">Customer Name</span>
                    <p className="font-semibold text-[#001735] mt-0.5">
                      {drawerTicket.customerName}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#667085]">Contact Phone</span>
                    <p className="font-semibold text-[#001735] flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-[#DDA746]" />
                      {drawerTicket.customerPhone}
                    </p>
                  </div>
                  {(drawerTicket.customerEmail || linkedCustomer?.email) && (
                    <div>
                      <span className="text-[11px] text-[#667085]">Email</span>
                      <p className="text-[#001735] flex items-center gap-1 mt-0.5 truncate">
                        <Mail className="w-3 h-3 text-[#98A2B3] shrink-0" />
                        <span className="truncate">
                          {drawerTicket.customerEmail || linkedCustomer?.email}
                        </span>
                      </p>
                    </div>
                  )}
                  {(drawerTicket.installationName || drawerTicket.installationId) && (
                    <div>
                      <span className="text-[11px] text-[#667085]">Linked Installation</span>
                      <p className="font-medium text-[#001735] mt-0.5">
                        {drawerTicket.installationName || 'Solar System'}
                        {drawerTicket.installationId && (
                          <span className="text-[11px] text-[#667085] ml-1">
                            ({drawerTicket.installationId})
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <span className="text-[11px] text-[#667085]">Service Address</span>
                    <p className="text-[#001735] flex items-start gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-[#DDA746] shrink-0 mt-0.5" />
                      {drawerTicket.address}
                    </p>
                  </div>
                </div>
              </div>

              {/* Assignment Information Card */}
              <div className="rounded-xl border border-[#EAECF0] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#DDA746]" />
                    Assignment Details
                  </h4>
                  {drawerTicket.status !== 'resolved' && drawerTicket.status !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAssignModalTicket(drawerTicket);
                        setSelectedTechForAssign(
                          drawerTicket.assignedTechnician &&
                            drawerTicket.assignedTechnician !== 'Unassigned'
                            ? drawerTicket.assignedTechnician
                            : ''
                        );
                      }}
                      className="text-xs font-semibold text-[#C48E28] hover:text-[#001735] cursor-pointer"
                    >
                      Change Assignment
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[#667085]">Assigned Technician</span>
                    <p className="font-semibold text-[#172033] mt-0.5">
                      {drawerTicket.assignedTechnician || 'Unassigned'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#667085]">System Capacity</span>
                    <p className="font-semibold text-[#172033] flex items-center gap-1 mt-0.5">
                      <Zap className="w-3 h-3 text-[#DDA746]" />
                      {drawerTicket.systemCapacityKw
                        ? `${drawerTicket.systemCapacityKw} kW Plant`
                        : 'Standard'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Repair Information & Photo Evidence Section */}
              <div className="rounded-xl border border-[#E4E7EC] p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#001735] uppercase tracking-wider flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-[#DDA746]" />
                    Technician Repair Evidence & Notes
                  </h4>
                  {drawerTicket.repairEvidence?.completionDate && (
                    <span className="text-[11px] text-[#027A48] font-semibold bg-[#ECFDF3] px-2 py-0.5 rounded">
                      Completed {drawerTicket.repairEvidence.completionDate}
                    </span>
                  )}
                </div>

                {drawerTicket.repairEvidence ? (
                  <div className="space-y-3.5 text-xs">
                    {/* Diagnosis notes */}
                    {drawerTicket.repairEvidence.diagnosisNotes && (
                      <div>
                        <span className="font-semibold text-[#172033] block">
                          Diagnosis Findings:
                        </span>
                        <p className="text-[#667085] mt-1 p-2.5 bg-[#F7F8FA] rounded-lg border border-[#E4E7EC] leading-relaxed">
                          {drawerTicket.repairEvidence.diagnosisNotes}
                        </p>
                      </div>
                    )}

                    {/* Repair action notes */}
                    {drawerTicket.repairEvidence.repairNotes && (
                      <div>
                        <span className="font-semibold text-[#172033] block">
                          Corrective Actions Taken:
                        </span>
                        <p className="text-[#667085] mt-1 p-2.5 bg-[#F7F8FA] rounded-lg border border-[#E4E7EC] leading-relaxed">
                          {drawerTicket.repairEvidence.repairNotes}
                        </p>
                      </div>
                    )}

                    {/* Reviewer feedback if requested further work */}
                    {drawerTicket.repairEvidence.reviewNotes && (
                      <div className="p-2.5 bg-[#FFFAEB] border border-[#FEDF89] rounded-lg text-[#B54708]">
                        <span className="font-bold block">HQ Review Feedback:</span>
                        <p className="mt-0.5">{drawerTicket.repairEvidence.reviewNotes}</p>
                      </div>
                    )}

                    {/* Before & After Photo Evidence */}
                    <div className="pt-2">
                      <span className="font-semibold text-[#172033] block mb-2">
                        Site Photographic Evidence (Click image to expand):
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {/* Before repair */}
                        <div>
                          <span className="text-[10px] text-[#667085] font-semibold uppercase block mb-1">
                            Before Repair
                          </span>
                          {drawerTicket.repairEvidence.beforeImages &&
                          drawerTicket.repairEvidence.beforeImages.length > 0 ? (
                            <div
                              onClick={() =>
                                setPreviewImage(drawerTicket.repairEvidence!.beforeImages![0])
                              }
                              className="relative group rounded-lg overflow-hidden border border-[#E4E7EC] cursor-pointer bg-[#F7F8FA] aspect-4/3"
                            >
                              <img
                                src={drawerTicket.repairEvidence.beforeImages[0]}
                                alt="Before repair observation"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute inset-0 bg-[#001126]/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <ZoomIn className="w-5 h-5" />
                              </div>
                            </div>
                          ) : (
                            <div className="h-28 rounded-lg border border-dashed border-[#E4E7EC] bg-[#F7F8FA] flex items-center justify-center text-[#98A2B3] text-[11px]">
                              No before image
                            </div>
                          )}
                        </div>

                        {/* After repair */}
                        <div>
                          <span className="text-[10px] text-[#667085] font-semibold uppercase block mb-1">
                            After Repair
                          </span>
                          {drawerTicket.repairEvidence.afterImages &&
                          drawerTicket.repairEvidence.afterImages.length > 0 ? (
                            <div
                              onClick={() =>
                                setPreviewImage(drawerTicket.repairEvidence!.afterImages![0])
                              }
                              className="relative group rounded-lg overflow-hidden border border-[#E4E7EC] cursor-pointer bg-[#F7F8FA] aspect-4/3"
                            >
                              <img
                                src={drawerTicket.repairEvidence.afterImages[0]}
                                alt="After repair inspection"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <div className="absolute inset-0 bg-[#001126]/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <ZoomIn className="w-5 h-5" />
                              </div>
                            </div>
                          ) : (
                            <div className="h-28 rounded-lg border border-dashed border-[#E4E7EC] bg-[#F7F8FA] flex items-center justify-center text-[#98A2B3] text-[11px]">
                              Pending completion
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 px-4 text-center bg-[#F7F8FA] rounded-lg border border-dashed border-[#E4E7EC]">
                    <Clock className="w-5 h-5 text-[#98A2B3] mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-[#172033]">
                      No repair evidence submitted yet
                    </p>
                    <p className="text-[11px] text-[#667085] mt-0.5">
                      Assigned technician will upload site diagnostic notes and before/after photos upon inspection.
                    </p>
                  </div>
                )}
              </div>
              {/* Structured Ticket Images (if present via TicketImage[]) */}
              {drawerTicket.images && drawerTicket.images.length > 0 && (
                <div className="rounded-xl border border-[#EAECF0] p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-[#001735]">
                    Ticket Photos by Stage ({drawerTicket.images.length})
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {drawerTicket.images.map((img) => (
                      <div key={img.id} className="space-y-1">
                        <span className="text-[10px] font-semibold text-[#667085] block">
                          {IMAGE_STAGE_LABELS[img.stage] || img.stage}
                        </span>
                        <div
                          onClick={() => setPreviewImage(img.url)}
                          className="relative group rounded-lg overflow-hidden border border-[#EAECF0] cursor-pointer bg-[#F5F6F8] aspect-4/3"
                        >
                          <img
                            src={img.thumbnailUrl || img.url}
                            alt={img.caption || IMAGE_STAGE_LABELS[img.stage]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        {img.caption && (
                          <p className="text-[10px] text-[#667085] truncate">{img.caption}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Resolution Details (when present) */}
              {drawerTicket.resolution && (
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3]/50 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#15803D]">Resolution Details</h4>
                    <span className="text-[11px] text-[#15803D]">
                      {formatDate(drawerTicket.resolution.resolvedAt)}
                    </span>
                  </div>
                  {drawerTicket.resolution.rootCause && (
                    <p className="text-[#001735]">
                      <strong>Root Cause:</strong> {drawerTicket.resolution.rootCause}
                    </p>
                  )}
                  <p className="text-[#475467] leading-relaxed">
                    {drawerTicket.resolution.technicianNotes}
                  </p>
                  {drawerTicket.resolution.partsReplaced &&
                    drawerTicket.resolution.partsReplaced.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {drawerTicket.resolution.partsReplaced.map((part, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-full bg-white border border-[#BBF7D0] text-[11px] text-[#15803D]"
                          >
                            {part}
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              )}

              {/* Customer Feedback (when present) */}
              {drawerTicket.feedback && (
                <div className="rounded-xl border border-[#F2C66D]/70 bg-[#FFFDF7] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#DDA746] fill-[#DDA746]" />
                      Customer Feedback
                    </h4>
                    <span className="font-bold text-[#9A6B16]">
                      {drawerTicket.feedback.rating} / 5
                    </span>
                  </div>
                  {drawerTicket.feedback.comment && (
                    <p className="text-[#475467] leading-relaxed">
                      "{drawerTicket.feedback.comment}"
                    </p>
                  )}
                  {(drawerTicket.feedback.technicianPunctuality || drawerTicket.feedback.workQuality) && (
                    <div className="flex flex-wrap gap-3 text-[11px] text-[#667085] pt-1">
                      {drawerTicket.feedback.technicianPunctuality && (
                        <span>Punctuality: {drawerTicket.feedback.technicianPunctuality}/5</span>
                      )}
                      {drawerTicket.feedback.workQuality && (
                        <span>Work Quality: {drawerTicket.feedback.workQuality}/5</span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Status History Timeline */}
              <div className="rounded-xl border border-[#EAECF0] p-4 space-y-3">
                <h4 className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#DDA746]" />
                  Status History ({drawerTicket.updates?.length || 0})
                </h4>

                {drawerTicket.status !== 'closed' && (
                  <form onSubmit={handleAddAdminUpdate} className="flex gap-2">
                    <input
                      type="text"
                      value={adminUpdateText}
                      onChange={(e) => setAdminUpdateText(e.target.value)}
                      placeholder="Add an admin status update..."
                      className="flex-1 h-8 px-3 text-xs bg-[#F5F6F8] focus:bg-white border border-[#EAECF0] rounded-lg text-[#001735] focus:outline-none focus:border-[#DDA746]"
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      disabled={!adminUpdateText.trim()}
                      className="h-8 px-2.5 text-xs shrink-0"
                      icon={<PlusCircle className="w-3.5 h-3.5" />}
                    >
                      Add
                    </Button>
                  </form>
                )}

                {!drawerTicket.updates || drawerTicket.updates.length === 0 ? (
                  <p className="text-xs text-[#667085]">
                    No status updates recorded for this ticket yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {drawerTicket.updates.map((upd) => (
                      <div key={upd.id} className="p-2.5 rounded-lg bg-[#F5F6F8] text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#001735]">{upd.title}</span>
                          <span className="text-[10px] text-[#667085] shrink-0">
                            {formatDateTime(upd.timestamp)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#475467]">{upd.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 bg-[#F8F9FB] border-t border-[#EAECF0] sticky bottom-0 flex items-center justify-between gap-3">
              {drawerTicket.status === 'awaiting_review' ? (
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setReviewModalTicket(drawerTicket);
                    setIsRevisionMode(false);
                  }}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Review & Approve
                </Button>
              ) : drawerTicket.status === 'resolved' ? (
                <div className="flex items-center justify-between w-full gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCloseConfirmTicket(drawerTicket)}
                    icon={<Lock className="w-3.5 h-3.5" />}
                  >
                    Close Ticket
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDrawerTicket(null)}>
                    Done
                  </Button>
                </div>
              ) : drawerTicket.status === 'closed' ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs text-[#667085]">
                    Ticket closed{drawerTicket.closedAt ? ` on ${formatDate(drawerTicket.closedAt)}` : ''}.
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setDrawerTicket(null)}>
                    Close
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between w-full">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAssignModalTicket(drawerTicket);
                      setSelectedTechForAssign(
                        drawerTicket.assignedTechnician &&
                          drawerTicket.assignedTechnician !== 'Unassigned'
                          ? drawerTicket.assignedTechnician
                          : ''
                      );
                    }}
                    icon={<UserCheck className="w-4 h-4" />}
                  >
                    {drawerTicket.assignedTechnician && drawerTicket.assignedTechnician !== 'Unassigned'
                      ? 'Reassign Technician'
                      : 'Assign Technician'}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDrawerTicket(null)}
                  >
                    Done
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. Technician Assignment Modal */}
      <Modal
        isOpen={!!assignModalTicket}
        onClose={() => {
          setAssignModalTicket(null);
          setSelectedTechForAssign('');
        }}
        title={`Assign Technician — ${assignModalTicket?.ticketNumber || ''}`}
        description="Select an available technician for service dispatch"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAssignModalTicket(null);
                setSelectedTechForAssign('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedTechForAssign}
              onClick={handleConfirmAssignment}
            >
              Confirm Assignment
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#667085]">
            Choose a field specialist to handle{' '}
            <strong className="text-[#172033]">{assignModalTicket?.customerName}</strong>'s{' '}
            {assignModalTicket?.issue || 'service issue'}.
          </p>

          <div className="space-y-2">
            {technicians.map((tech) => {
              const isInactive = tech.employmentStatus === 'inactive' || tech.status === 'unavailable';
              const isSelected = selectedTechForAssign === tech.name;

              return (
                <div
                  key={tech.id}
                  onClick={() => !isInactive && setSelectedTechForAssign(tech.name)}
                  className={cn(
                    'p-3.5 rounded-xl border flex items-center justify-between transition-all select-none',
                    isInactive
                      ? 'opacity-50 bg-[#F9FAFB] border-[#E4E7EC] cursor-not-allowed'
                      : isSelected
                      ? 'border-[#DDA746] bg-[#DDA746]/10 shadow-xs ring-1 ring-[#DDA746] cursor-pointer'
                      : 'border-[#E4E7EC] hover:border-[#DDA746]/50 bg-white cursor-pointer'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-full font-bold flex items-center justify-center text-xs shrink-0',
                        isSelected ? 'bg-[#001735] text-[#F2C66D]' : 'bg-[#F2F4F7] text-[#172033]'
                      )}
                    >
                      {tech.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#172033] text-xs">{tech.name}</span>
                        {isInactive && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]">
                            Inactive / Unavailable
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#667085] flex items-center gap-1.5 mt-0.5">
                        <span>{tech.zone}</span>
                        <span>•</span>
                        <span>{tech.phone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={cn(
                        'text-[11px] font-semibold px-2 py-0.5 rounded-full',
                        tech.activeTicketsCount === 0
                          ? 'bg-[#ECFDF3] text-[#027A48]'
                          : 'bg-[#F2F4F7] text-[#344054]'
                      )}
                    >
                      {tech.activeTicketsCount} active jobs
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* 6. Repair Review & Approval Modal */}
      <Modal
        isOpen={!!reviewModalTicket}
        onClose={() => {
          setReviewModalTicket(null);
          setRevisionReason('');
          setIsRevisionMode(false);
        }}
        title={`Review Repair Evidence — ${reviewModalTicket?.ticketNumber || ''}`}
        description="Verify photographic evidence and completion notes before marking resolved"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setReviewModalTicket(null);
                setIsRevisionMode(false);
              }}
            >
              Cancel
            </Button>

            {!isRevisionMode ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[#B54708] border-[#FEDF89] hover:bg-[#FFFAEB]"
                  onClick={() => setIsRevisionMode(true)}
                >
                  Request Further Work
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => reviewModalTicket && handleApproveRepair(reviewModalTicket.id)}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Approve & Resolve
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={!revisionReason.trim()}
                onClick={() => reviewModalTicket && handleRequestRevision(reviewModalTicket.id)}
              >
                Send Revision Notice
              </Button>
            )}
          </div>
        }
      >
        {reviewModalTicket && (
          <div className="space-y-4 text-xs">
            {!isRevisionMode ? (
              <>
                <div className="p-3 bg-[#F7F8FA] rounded-lg border border-[#E4E7EC]">
                  <span className="text-[10px] text-[#667085] font-bold uppercase">
                    Technician Findings & Work Performed
                  </span>
                  <p className="font-semibold text-xs text-[#172033] mt-1">
                    {reviewModalTicket.repairEvidence?.repairNotes ||
                      'Technician indicated all string connections repaired.'}
                  </p>
                </div>

                {/* Before/After Evidence Photos */}
                <div>
                  <span className="font-semibold text-xs text-[#001735] block mb-2">
                    Visual Evidence Comparison
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-[11px] text-[#667085] font-medium">
                        Before Repair
                      </span>
                      {reviewModalTicket.repairEvidence?.beforeImages?.[0] ? (
                        <div
                          onClick={() =>
                            setPreviewImage(reviewModalTicket.repairEvidence!.beforeImages![0])
                          }
                          className="rounded-xl overflow-hidden border border-[#EAECF0] aspect-4/3 cursor-pointer bg-[#F5F6F8]"
                        >
                          <img
                            src={reviewModalTicket.repairEvidence.beforeImages[0]}
                            alt="Before repair"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="aspect-4/3 rounded-xl border border-dashed border-[#EAECF0] bg-[#F5F6F8] flex items-center justify-center text-[11px] text-[#667085] text-center px-2">
                          No before image uploaded
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] text-[#15803D] font-medium">
                        After Repair
                      </span>
                      {reviewModalTicket.repairEvidence?.afterImages?.[0] ? (
                        <div
                          onClick={() =>
                            setPreviewImage(reviewModalTicket.repairEvidence!.afterImages![0])
                          }
                          className="rounded-xl overflow-hidden border border-[#BBF7D0] aspect-4/3 cursor-pointer bg-[#F5F6F8]"
                        >
                          <img
                            src={reviewModalTicket.repairEvidence.afterImages[0]}
                            alt="After repair"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="aspect-4/3 rounded-xl border border-dashed border-[#EAECF0] bg-[#F5F6F8] flex items-center justify-center text-[11px] text-[#667085] text-center px-2">
                          No after image uploaded
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-[#FFFAEB] border border-[#FEDF89] rounded-lg flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#B54708] shrink-0 mt-0.5" />
                  <div className="text-[11px] text-[#B54708] leading-relaxed">
                    Specify the technical deficiency or missing evidence. The ticket will return to
                    <strong> In Progress</strong> status for technician follow-up.
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Reason for Revision / Additional Work Required
                  </label>
                  <textarea
                    rows={3}
                    value={revisionReason}
                    onChange={(e) => setRevisionReason(e.target.value)}
                    placeholder="e.g. Please measure string VOC under direct noon sun and attach earth continuity certificate..."
                    className="w-full p-2.5 text-xs text-[#172033] rounded-lg border border-[#E4E7EC] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* 7. Image Preview Lightbox */}
      {previewImage && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#001126]/85 backdrop-blur-sm"
            onClick={() => setPreviewImage(null)}
          />
          <div className="relative z-10 max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-white/20">
            <div className="p-3.5 bg-[#001735] text-white flex items-center justify-between">
              <span className="text-xs font-semibold">Technical Inspection Photo Preview</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1 text-[#98A2B3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-2 bg-black flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={previewImage}
                alt="Enlarged evidence"
                className="max-h-[70vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* 8. Add Ticket Modal */}
      <Modal
        isOpen={isAddTicketOpen}
        onClose={() => {
          setIsAddTicketOpen(false);
          setFormErrors({});
        }}
        title="Add Customer Service Ticket"
        description="Log a customer service or maintenance request"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsAddTicketOpen(false);
                setFormErrors({});
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => handleCreateTicketSubmit()}>
              Create Ticket
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateTicketSubmit} className="space-y-3.5 text-xs" noValidate>
          <Input
            label="Customer Full Name"
            value={newCustomerName}
            onChange={(e) => {
              setNewCustomerName(e.target.value);
              if (formErrors.customerName) {
                setFormErrors((prev) => ({ ...prev, customerName: '' }));
              }
            }}
            placeholder="e.g. Ramesh Kumar"
            error={formErrors.customerName}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Phone"
              value={newCustomerPhone}
              onChange={(e) => {
                setNewCustomerPhone(e.target.value);
                if (formErrors.customerPhone) {
                  setFormErrors((prev) => ({ ...prev, customerPhone: '' }));
                }
              }}
              placeholder="+91 98450 00000"
              error={formErrors.customerPhone}
              required
            />
            <Input
              label="System Capacity (kW)"
              type="number"
              min="1"
              value={newCapacity}
              onChange={(e) => {
                setNewCapacity(e.target.value);
                if (formErrors.capacity) {
                  setFormErrors((prev) => ({ ...prev, capacity: '' }));
                }
              }}
              placeholder="10"
              error={formErrors.capacity}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Issue Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                className="w-full h-[42px] bg-white text-sm text-[#001735] px-3 rounded-lg border border-[#E4E7EC] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              >
                <option value="Solar Panel">Solar Panel</option>
                <option value="Inverter">Inverter</option>
                <option value="Battery">Battery</option>
                <option value="Monitoring System">Monitoring System</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Priority
              </label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                className="w-full h-[42px] bg-white text-sm text-[#001735] px-3 rounded-lg border border-[#E4E7EC] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <Input
            label="Issue Description"
            value={newIssue}
            onChange={(e) => {
              setNewIssue(e.target.value);
              if (formErrors.issue) {
                setFormErrors((prev) => ({ ...prev, issue: '' }));
              }
            }}
            placeholder="e.g. Inverter Error Code 04 / Inconsistent Yield"
            error={formErrors.issue}
            required
          />

          <Input
            label="Service Installation Address"
            value={newAddress}
            onChange={(e) => {
              setNewAddress(e.target.value);
              if (formErrors.address) {
                setFormErrors((prev) => ({ ...prev, address: '' }));
              }
            }}
            placeholder="e.g. Plot 24, Jubilee Hills, Hyderabad"
            error={formErrors.address}
            required
          />
        </form>
      </Modal>
      {/* 9. Close Ticket Confirmation Modal */}
      <Modal
        isOpen={!!closeConfirmTicket}
        onClose={() => setCloseConfirmTicket(null)}
        title={`Close Ticket — ${closeConfirmTicket?.ticketNumber || ''}`}
        description="Finalize this resolved service ticket"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setCloseConfirmTicket(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleConfirmCloseTicket}
              icon={<Lock className="w-3.5 h-3.5" />}
            >
              Confirm Close
            </Button>
          </div>
        }
      >
        <p className="text-xs text-[#475467] leading-relaxed">
          Closing <strong>{closeConfirmTicket?.ticketNumber}</strong> marks the lifecycle as{' '}
          <strong>Closed</strong> and removes it from active workloads. Resolved and historical
          records remain visible.
        </p>
      </Modal>
    </div>
  );
};
