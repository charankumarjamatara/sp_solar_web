import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { KpiCard } from '../../components/ui/KpiCard';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  Target,
  Activity,
  CheckCircle2,
  XCircle,
  Search,
  Download,
  RotateCcw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Zap,
  Building,
  Home,
  Factory,
  Clock,
  Eye,
  X,
  FileText,
  PlusCircle,
  Plus,
  Edit2,
  Sparkles,
  ExternalLink,
  ClipboardList,
  IndianRupee,
} from 'lucide-react';
import { useLeads } from '../../context/useLeads';
import { useTeam } from '../../context/useTeam';
import type { Lead, LeadStatus } from '../../types';
import { formatDate, formatDateTime, formatCurrency } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const ALL_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'site_visit_scheduled', label: 'Site Visit Scheduled' },
  { value: 'quotation_sent', label: 'Quotation Sent' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'rejected', label: 'Rejected' },
];

const PROPERTY_TYPES = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'agricultural', label: 'Agricultural' },
  { value: 'other', label: 'Other' },
];

const DEFAULT_LEAD_SOURCES = [
  'Website Enquiry',
  'Field Sales',
  'Referral',
  'Walk-in',
  'Phone Call',
  'Partner',
];

interface LeadFormState {
  customerName: string;
  contactNumber: string;
  email: string;
  location: string;
  propertyType: string;
  inquiryType: string;
  estimatedCapacityKw: string;
  estimatedValueInr: string;
  requirements: string;
  leadSource: string;
  assignedSalesperson: string;
  nextFollowUpDate: string;
  notes: string;
  additionalRemarks: string;
}

const INITIAL_FORM_STATE: LeadFormState = {
  customerName: '',
  contactNumber: '',
  email: '',
  location: '',
  propertyType: 'residential',
  inquiryType: '',
  estimatedCapacityKw: '10',
  estimatedValueInr: '',
  requirements: '',
  leadSource: 'Website Enquiry',
  assignedSalesperson: '',
  nextFollowUpDate: '',
  notes: '',
  additionalRemarks: '',
};

export const AdminLeadsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkLeadParam = searchParams.get('lead');
  const {
    leads,
    addLead,
    updateLead,
    updateLeadStatus,
    addLeadActivity,
    updateLeadFollowUp,
    addLeadFeedback,
  } = useLeads();
  const { salespeople } = useTeam();

  // Search, filter, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [salespersonFilter, setSalespersonFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'capacity_desc' | 'capacity_asc'>('date_desc');

  // Drawer & modal state
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [wonConfirmLead, setWonConfirmLead] = useState<Lead | null>(null);
  const [lostReasonModalLead, setLostReasonModalLead] = useState<Lead | null>(null);
  const [lostReasonInput, setLostReasonInput] = useState('');
  const [newNoteInput, setNewNoteInput] = useState('');
  const [adminFeedbackInput, setAdminFeedbackInput] = useState('');
  const [adminFeedbackError, setAdminFeedbackError] = useState('');
  const [editFollowUpDate, setEditFollowUpDate] = useState<string>('');
  const [isEditingFollowUp, setIsEditingFollowUp] = useState(false);

  // Add / Edit Lead Modal state
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [leadForm, setLeadForm] = useState<LeadFormState>(INITIAL_FORM_STATE);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);

  // Feedback banner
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

  // 1. Dynamic Summary Metrics from shared lead state (rejected excluded from active)
  const totalLeads = leads.length;
  const newLeads = leads.filter((l) => l.status === 'new').length;
  const activeLeads = leads.filter(
    (l) => l.status !== 'won' && l.status !== 'lost' && l.status !== 'rejected'
  ).length;
  const wonLeads = leads.filter((l) => l.status === 'won').length;

  // Dynamic filter lists
  const availableSalespeople = useMemo(() => {
    const set = new Set<string>();
    salespeople.forEach((sp) => set.add(sp.name));
    leads.forEach((l) => {
      if (l.assignedSalesperson) set.add(l.assignedSalesperson);
    });
    return Array.from(set).sort();
  }, [salespeople, leads]);

  const availableSources = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.leadSource) set.add(l.leadSource);
    });
    return Array.from(set).sort();
  }, [leads]);

  const formLeadSources = useMemo(() => {
    const set = new Set<string>([...DEFAULT_LEAD_SOURCES, ...availableSources]);
    return Array.from(set).sort();
  }, [availableSources]);

  // 2. Filter & Sort Leads
  const filteredLeads = useMemo(() => {
    return leads
      .filter((lead) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesName = lead.customerName.toLowerCase().includes(q);
          const matchesCode = lead.leadNumber.toLowerCase().includes(q);
          const matchesPhone = lead.contactNumber.toLowerCase().includes(q);
          const matchesEmail = (lead.email || '').toLowerCase().includes(q);
          const matchesLocation = lead.location.toLowerCase().includes(q);
          const matchesSalesperson = lead.assignedSalesperson.toLowerCase().includes(q);
          if (
            !matchesName &&
            !matchesCode &&
            !matchesPhone &&
            !matchesEmail &&
            !matchesLocation &&
            !matchesSalesperson
          ) {
            return false;
          }
        }

        if (statusFilter !== 'all') {
          if (statusFilter === 'site_visit_scheduled') {
            if (lead.status !== 'site_visit_scheduled' && lead.status !== 'site_visit') {
              return false;
            }
          } else if (lead.status !== statusFilter) {
            return false;
          }
        }

        if (sourceFilter !== 'all' && lead.leadSource !== sourceFilter) {
          return false;
        }

        if (salespersonFilter !== 'all' && lead.assignedSalesperson !== salespersonFilter) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_desc') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === 'date_asc') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'capacity_desc') {
          return b.estimatedCapacityKw - a.estimatedCapacityKw;
        }
        if (sortBy === 'capacity_asc') {
          return a.estimatedCapacityKw - b.estimatedCapacityKw;
        }
        return 0;
      });
  }, [leads, searchQuery, statusFilter, sourceFilter, salespersonFilter, sortBy]);

  const hasActiveFilters =
    searchQuery !== '' ||
    statusFilter !== 'all' ||
    sourceFilter !== 'all' ||
    salespersonFilter !== 'all' ||
    sortBy !== 'date_desc';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSourceFilter('all');
    setSalespersonFilter('all');
    setSortBy('date_desc');
  };

  // Current active lead in detail drawer (supports ?lead=<leadNumber> deep link)
  const activeSelectedLead = useMemo(() => {
    const target = selectedLeadId || deepLinkLeadParam;
    if (!target) return null;
    return (
      leads.find(
        (l) =>
          l.id === target ||
          l.leadNumber.toLowerCase() === target.toLowerCase()
      ) || null
    );
  }, [leads, selectedLeadId, deepLinkLeadParam]);

  const handleCloseLeadDrawer = () => {
    setSelectedLeadId(null);
    if (deepLinkLeadParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('lead');
      setSearchParams(next, { replace: true });
    }
  };

  // Linked salesperson record from TeamProvider
  const assignedSalespersonRecord = useMemo(() => {
    if (!activeSelectedLead) return null;
    return (
      salespeople.find(
        (sp) =>
          (activeSelectedLead.salespersonId && sp.id === activeSelectedLead.salespersonId) ||
          sp.name === activeSelectedLead.assignedSalesperson
      ) || null
    );
  }, [salespeople, activeSelectedLead]);

  // 3. Add / Edit Lead Helpers
  const handleOpenAddModal = () => {
    setEditingLead(null);
    setLeadForm({
      ...INITIAL_FORM_STATE,
      assignedSalesperson: availableSalespeople[0] || '',
    });
    setFormErrors({});
    setIsLeadModalOpen(true);
  };

  const handleOpenEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setLeadForm({
      customerName: lead.customerName,
      contactNumber: lead.contactNumber,
      email: lead.email || '',
      location: lead.location,
      propertyType: lead.propertyType || 'residential',
      inquiryType: lead.inquiryType || '',
      estimatedCapacityKw: String(lead.estimatedCapacityKw || ''),
      estimatedValueInr:
        lead.estimatedValueInr != null && lead.estimatedValueInr > 0
          ? String(lead.estimatedValueInr)
          : '',
      requirements: lead.requirements || '',
      leadSource: lead.leadSource || 'Website Enquiry',
      assignedSalesperson: lead.assignedSalesperson || availableSalespeople[0] || '',
      nextFollowUpDate: lead.nextFollowUpDate || '',
      notes: lead.notes || '',
      additionalRemarks: lead.additionalRemarks || '',
    });
    setFormErrors({});
    setIsLeadModalOpen(true);
  };

  const handleCloseLeadModal = () => {
    setIsLeadModalOpen(false);
    setEditingLead(null);
    setFormErrors({});
    setIsSubmittingLead(false);
  };

  const handleLeadFormChange = (field: keyof LeadFormState, value: string) => {
    setLeadForm((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmitLeadForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmittingLead) return;

    const errors: Record<string, string> = {};
    if (!leadForm.customerName.trim()) {
      errors.customerName = 'Customer name is required.';
    }

    const phoneRegex = /^[+]?[0-9\s-]{8,16}$/;
    if (!leadForm.contactNumber.trim()) {
      errors.contactNumber = 'Contact number is required.';
    } else if (!phoneRegex.test(leadForm.contactNumber.trim())) {
      errors.contactNumber = 'Enter a valid phone number (8–16 digits).';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (leadForm.email.trim() && !emailRegex.test(leadForm.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!leadForm.location.trim()) {
      errors.location = 'Installation location is required.';
    }

    const parsedCapacity = Number(leadForm.estimatedCapacityKw);
    if (!leadForm.estimatedCapacityKw.trim() || Number.isNaN(parsedCapacity) || parsedCapacity <= 0) {
      errors.estimatedCapacityKw = 'Enter a valid capacity in kW.';
    }

    let parsedEstimatedValue: number | undefined;
    if (leadForm.estimatedValueInr.trim()) {
      const val = Number(leadForm.estimatedValueInr);
      if (Number.isNaN(val) || val <= 0) {
        errors.estimatedValueInr = 'Estimated value must be a positive amount.';
      } else {
        parsedEstimatedValue = val;
      }
    }

    if (!leadForm.assignedSalesperson.trim()) {
      errors.assignedSalesperson = 'Assign a salesperson.';
    }

    const matchedSalesperson = salespeople.find(
      (sp) => sp.name === leadForm.assignedSalesperson.trim()
    );

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmittingLead(true);

    if (editingLead) {
      const result = updateLead(editingLead.id, {
        customerName: leadForm.customerName.trim(),
        contactNumber: leadForm.contactNumber.trim(),
        email: leadForm.email.trim() || undefined,
        location: leadForm.location.trim(),
        propertyType: leadForm.propertyType,
        systemType: leadForm.propertyType,
        inquiryType: leadForm.inquiryType.trim() || undefined,
        estimatedCapacityKw: parsedCapacity,
        estimatedValueInr: parsedEstimatedValue,
        requirements: leadForm.requirements.trim() || undefined,
        leadSource: leadForm.leadSource.trim() || 'Website Enquiry',
        salespersonId: matchedSalesperson?.id || editingLead.salespersonId,
        assignedSalesperson: leadForm.assignedSalesperson.trim(),
        nextFollowUpDate: leadForm.nextFollowUpDate || undefined,
        notes: leadForm.notes.trim() || undefined,
        additionalRemarks: leadForm.additionalRemarks.trim() || undefined,
      });

      setIsSubmittingLead(false);
      if (result.success) {
        showNotification('success', `Lead ${editingLead.leadNumber} updated successfully.`);
        handleCloseLeadModal();
      } else {
        setFormErrors({ form: result.message });
      }
    } else {
      const result = addLead({
        customerName: leadForm.customerName.trim(),
        contactNumber: leadForm.contactNumber.trim(),
        email: leadForm.email.trim() || undefined,
        location: leadForm.location.trim(),
        propertyType: leadForm.propertyType,
        systemType: leadForm.propertyType,
        inquiryType: leadForm.inquiryType.trim() || undefined,
        estimatedCapacityKw: parsedCapacity,
        estimatedValueInr: parsedEstimatedValue,
        requirements: leadForm.requirements.trim() || undefined,
        leadSource: leadForm.leadSource.trim() || 'Website Enquiry',
        salespersonId: matchedSalesperson?.id,
        assignedSalesperson: leadForm.assignedSalesperson.trim(),
        nextFollowUpDate: leadForm.nextFollowUpDate || undefined,
        notes: leadForm.notes.trim() || undefined,
        additionalRemarks: leadForm.additionalRemarks.trim() || undefined,
        status: 'new',
      });

      setIsSubmittingLead(false);
      if (result.success) {
        showNotification('success', result.message);
        handleCloseLeadModal();
      } else {
        setFormErrors({ form: 'Could not create lead. Please try again.' });
      }
    }
  };

  // 4. Status Change Interaction Handler
  const handleStatusChangeRequest = (lead: Lead, newStatus: LeadStatus) => {
    if (lead.status === newStatus) return;

    if (newStatus === 'won') {
      setWonConfirmLead(lead);
      return;
    }

    if (newStatus === 'lost') {
      setLostReasonModalLead(lead);
      setLostReasonInput(lead.lostReason || '');
      return;
    }

    const result = updateLeadStatus(lead.id, newStatus);
    if (result.success) {
      showNotification('success', result.message);
    }
  };

  const handleConfirmWon = () => {
    if (!wonConfirmLead) return;
    const result = updateLeadStatus(wonConfirmLead.id, 'won');
    if (result.success) {
      showNotification('success', `Lead ${wonConfirmLead.leadNumber} marked as Won.`);
    }
    setWonConfirmLead(null);
  };

  const handleConfirmLost = () => {
    if (!lostReasonModalLead) return;
    const result = updateLeadStatus(
      lostReasonModalLead.id,
      'lost',
      lostReasonInput.trim() || 'No specific loss reason provided.'
    );
    if (result.success) {
      showNotification('info', `Lead ${lostReasonModalLead.leadNumber} marked as Lost.`);
    }
    setLostReasonModalLead(null);
    setLostReasonInput('');
  };

  // Timeline note & follow-up date
  const handleAddTimelineNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSelectedLead || !newNoteInput.trim()) return;

    addLeadActivity(activeSelectedLead.id, {
      type: 'note',
      title: 'Admin Activity Note',
      description: newNoteInput.trim(),
      performedBy: 'Admin',
    });

    showNotification('success', 'Follow-up note added to lead timeline.');
    setNewNoteInput('');
  };

  const handleSaveFollowUpDate = () => {
    if (!activeSelectedLead || !editFollowUpDate) return;
    updateLeadFollowUp(activeSelectedLead.id, editFollowUpDate);
    setIsEditingFollowUp(false);
    showNotification('success', `Follow-up date scheduled for ${formatDate(editFollowUpDate)}.`);
  };

  const handleAddAdminFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSelectedLead) return;
    if (!adminFeedbackInput.trim()) {
      setAdminFeedbackError('Please enter feedback or instructions before submitting.');
      return;
    }
    const result = addLeadFeedback(
      activeSelectedLead.id,
      adminFeedbackInput.trim(),
      'Rajesh Sharma (Admin)'
    );
    if (result.success) {
      showNotification('success', result.message);
      setAdminFeedbackInput('');
      setAdminFeedbackError('');
    } else {
      setAdminFeedbackError(result.message);
    }
  };

  // 5. CSV Export
  const handleExportCSV = () => {
    const headers = [
      'Lead ID',
      'Customer Name',
      'Contact Number',
      'Email',
      'Location',
      'Property Type',
      'Estimated Capacity (kW)',
      'Estimated Value (INR)',
      'Lead Source',
      'Assigned Salesperson',
      'Status',
      'Date Added',
      'Last Follow-Up',
      'Next Follow-Up',
      'Lost Reason',
    ];

    const rows = filteredLeads.map((l) => [
      `"${l.leadNumber}"`,
      `"${l.customerName.replace(/"/g, '""')}"`,
      `"${l.contactNumber}"`,
      `"${l.email || ''}"`,
      `"${l.location.replace(/"/g, '""')}"`,
      `"${l.propertyType}"`,
      `"${l.estimatedCapacityKw}"`,
      `"${l.estimatedValueInr ?? ''}"`,
      `"${l.leadSource || ''}"`,
      `"${l.assignedSalesperson}"`,
      `"${l.status.replace(/_/g, ' ')}"`,
      `"${formatDate(l.createdAt)}"`,
      `"${l.lastFollowUpAt ? formatDate(l.lastFollowUpAt) : ''}"`,
      `"${l.nextFollowUpDate || 'Not scheduled'}"`,
      `"${(l.lostReason || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SP_Solar_Leads_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showNotification('success', `Exported ${filteredLeads.length} lead records to CSV.`);
  };

  const renderLeadStatusBadge = (status: LeadStatus) => {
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
  };

  const renderPropertyIcon = (type: string) => {
    switch (type) {
      case 'industrial':
        return <Factory className="w-3.5 h-3.5 text-[#DDA746] shrink-0" />;
      case 'commercial':
        return <Building className="w-3.5 h-3.5 text-[#001735] shrink-0" />;
      case 'residential':
        return <Home className="w-3.5 h-3.5 text-[#15803D] shrink-0" />;
      default:
        return <Zap className="w-3.5 h-3.5 text-[#667085] shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={cn(
            'p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all',
            feedback.type === 'success'
              ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
              : 'bg-[#EFF8FF] border-[#BAE6FD] text-[#0369A1]'
          )}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-75 transition-opacity cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <PageHeader
        title="Leads"
        description="Manage solar installation enquiries and track their progress."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenAddModal}
              icon={<Plus className="w-4 h-4" />}
            >
              Add Lead
            </Button>
          </div>
        }
      />

      {/* 4 Summary Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Leads"
          value={totalLeads}
          subtitle="All enquiries recorded"
          icon={<Target className="w-[18px] h-[18px]" />}
          accentColor="navy"
        />
        <KpiCard
          title="New Leads"
          value={newLeads}
          subtitle="Awaiting initial contact"
          icon={<Sparkles className="w-[18px] h-[18px]" />}
          accentColor="info"
        />
        <KpiCard
          title="Active Leads"
          value={activeLeads}
          subtitle="Currently in progress"
          icon={<Activity className="w-[18px] h-[18px]" />}
          accentColor="gold"
        />
        <KpiCard
          title="Won Leads"
          value={wonLeads}
          subtitle="Converted installations"
          icon={<CheckCircle2 className="w-[18px] h-[18px]" />}
          accentColor="success"
        />
      </div>

      {/* Search and Filter Panel */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          {/* Search Input */}
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, phone, email, location, or salesperson..."
              aria-label="Search leads"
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

          {/* Status Filter */}
          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | LeadStatus)}
              aria-label="Filter by Lead Status"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Statuses</option>
              {ALL_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          {/* Source Filter */}
          <div className="lg:col-span-2">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              aria-label="Filter by Lead Source"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Sources</option>
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          {/* Salesperson Filter */}
          <div className="lg:col-span-2">
            <select
              value={salespersonFilter}
              onChange={(e) => setSalespersonFilter(e.target.value)}
              aria-label="Filter by Assigned Salesperson"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="all">All Salespeople</option>
              {availableSalespeople.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Order */}
          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort leads"
              className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="capacity_desc">Capacity (High–Low)</option>
              <option value="capacity_asc">Capacity (Low–High)</option>
            </select>
          </div>
        </div>

        {/* Results Count & Clear Filters */}
        <div className="flex items-center justify-between text-xs text-[#667085] pt-2 border-t border-[#F0F2F5]">
          <span>
            Showing <strong className="text-[#001735]">{filteredLeads.length}</strong> of{' '}
            {totalLeads} leads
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

      {/* Leads List (Mobile Cards + Desktop Table) */}
      <Card>
        {filteredLeads.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Leads Found"
              description={
                hasActiveFilters
                  ? 'No installation enquiries match your active search or filters.'
                  : 'No customer leads are currently recorded.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Clear Filters
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={handleOpenAddModal} icon={<Plus className="w-4 h-4" />}>
                    Add First Lead
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile / Small Tablet Card List */}
            <div className="md:hidden divide-y divide-[#F0F2F5]">
              {filteredLeads.map((lead) => (
                <div
                  key={lead.id}
                  onClick={() => setSelectedLeadId(lead.id)}
                  className="p-4 space-y-3 hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#001735]">
                        {lead.leadNumber}
                      </span>
                      <p className="text-sm font-semibold text-[#001735] mt-0.5 truncate">
                        {lead.customerName}
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5 truncate">
                        {lead.location}
                      </p>
                    </div>
                    <div className="shrink-0">{renderLeadStatusBadge(lead.status)}</div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475467]">
                    <span className="inline-flex items-center gap-1">
                      {renderPropertyIcon(lead.propertyType)}
                      {lead.estimatedCapacityKw} kW <span className="capitalize text-[#667085]">({lead.propertyType})</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {lead.contactNumber}
                    </span>
                    {lead.estimatedValueInr != null && lead.estimatedValueInr > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-[#001735]">
                        {formatCurrency(lead.estimatedValueInr)}
                      </span>
                    )}
                    {lead.lastFollowUpAt && (
                      <span className="text-[11px] text-[#667085]">
                        Last F/U: {formatDate(lead.lastFollowUpAt)}
                      </span>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11px] text-[#667085] truncate">
                      {lead.assignedSalesperson} • {formatDate(lead.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(lead)}
                        className="h-8 px-2.5 text-xs"
                        icon={<Edit2 className="w-3 h-3" />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedLeadId(lead.id)}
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
                  <tr className="border-b border-[#EAECF0] bg-[#F8F9FB] text-xs font-semibold text-[#667085]">
                    <th className="py-3.5 px-4 whitespace-nowrap">Lead ID</th>
                    <th className="py-3.5 px-3">Customer</th>
                    <th className="py-3.5 px-3">Contact</th>
                    <th className="py-3.5 px-3">Location</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Est. Value</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Salesperson</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Last Follow-Up</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Created Date</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5] text-[13px] text-[#001735]">
                  {filteredLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer group"
                      onClick={() => setSelectedLeadId(lead.id)}
                    >
                      {/* Lead ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-xs text-[#001735] group-hover:text-[#C48E28] transition-colors">
                          {lead.leadNumber}
                        </span>
                      </td>

                      {/* Customer */}
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-[#001735] truncate max-w-[160px]" title={lead.customerName}>
                          {lead.customerName}
                        </div>
                        {lead.email && (
                          <div className="text-[11px] text-[#667085] truncate max-w-[160px]">
                            {lead.email}
                          </div>
                        )}
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-[#475467]">
                          <Phone className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                          <span>{lead.contactNumber}</span>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 text-xs text-[#475467]">
                          <MapPin className="w-3.5 h-3.5 text-[#DDA746] shrink-0" />
                          <span className="truncate max-w-[150px]" title={lead.location}>
                            {lead.location}
                          </span>
                        </div>
                      </td>

                      {/* Est. Value (INR) & Capacity */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="text-xs font-semibold text-[#001735]">
                          {lead.estimatedValueInr != null && lead.estimatedValueInr > 0
                            ? formatCurrency(lead.estimatedValueInr)
                            : '—'}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-[#667085]">
                          {renderPropertyIcon(lead.propertyType)}
                          <span>{lead.estimatedCapacityKw} kW</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {renderLeadStatusBadge(lead.status)}
                      </td>

                      {/* Salesperson */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-xs text-[#475467]">
                          <div className="w-6 h-6 rounded-full bg-[#001735]/[0.08] text-[#001735] font-bold text-[10px] flex items-center justify-center shrink-0">
                            {lead.assignedSalesperson.charAt(0)}
                          </div>
                          <div>
                            <div className="truncate max-w-[110px]" title={lead.assignedSalesperson}>
                              {lead.assignedSalesperson}
                            </div>
                            {lead.leadSource && (
                              <div className="text-[10px] text-[#98A2B3] truncate max-w-[110px]">
                                {lead.leadSource}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Last Follow-Up Date */}
                      <td className="py-3.5 px-3 text-[#667085] text-xs whitespace-nowrap">
                        {lead.lastFollowUpAt ? formatDate(lead.lastFollowUpAt) : '—'}
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-3 text-[#667085] text-xs whitespace-nowrap">
                        {formatDate(lead.createdAt)}
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(lead)}
                            className="p-1.5 text-[#667085] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-lg transition-colors cursor-pointer"
                            title="Edit lead"
                            aria-label={`Edit ${lead.leadNumber}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedLeadId(lead.id)}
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

      {/* Lead Details Slide-over Drawer */}
      {activeSelectedLead && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-[#001126]/45 backdrop-blur-[2px] flex justify-end transition-opacity"
          onClick={handleCloseLeadDrawer}
        >
          <div
            className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#EAECF0] bg-[#001735] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#001126] border border-[#F2C66D]/30 text-[#F2C66D] flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-base text-white truncate">
                      {activeSelectedLead.customerName}
                    </h3>
                    <Badge variant="gold" size="sm">
                      {activeSelectedLead.leadNumber}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#98A2B3] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 text-[#DDA746] shrink-0" />
                    <span className="truncate">{activeSelectedLead.location}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseLeadDrawer}
                className="p-1.5 rounded-lg text-[#98A2B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Status and Pipeline Stage */}
              <div className="bg-[#F5F6F8] rounded-2xl p-4 border border-[#EAECF0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#001735]">
                    Pipeline Stage
                  </span>
                  {renderLeadStatusBadge(activeSelectedLead.status)}
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#667085] mb-1.5">
                    Update Lead Status
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={activeSelectedLead.status}
                      onChange={(e) =>
                        handleStatusChangeRequest(activeSelectedLead, e.target.value as LeadStatus)
                      }
                      aria-label="Update lead stage"
                      className="flex-1 h-9 px-3 text-xs bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] font-medium cursor-pointer"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>

                    {activeSelectedLead.status !== 'won' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleStatusChangeRequest(activeSelectedLead, 'won')}
                        className="h-9 bg-[#15803D] hover:bg-[#166534] text-white shrink-0"
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        Mark Won
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Lost / Rejected Reason Display */}
              {(activeSelectedLead.status === 'lost' || activeSelectedLead.status === 'rejected') && (
                <div className="p-3.5 rounded-2xl bg-[#FEF3F2] border border-[#FECACA] text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[#B91C1C]">
                    <XCircle className="w-4 h-4" />
                    {activeSelectedLead.status === 'rejected'
                      ? 'Rejected Lead'
                      : 'Lost Opportunity'}
                  </div>
                  <p className="text-[#991B1B] leading-relaxed">
                    <strong>Notes:</strong>{' '}
                    {activeSelectedLead.lostReason ||
                      (activeSelectedLead.status === 'rejected'
                        ? 'This lead is retained for records and excluded from active lead counts.'
                        : 'No details specified.')}
                  </p>
                </div>
              )}

              {/* Customer Contact & Attribution */}
              <div className="bg-white rounded-2xl p-4 border border-[#EAECF0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#001735]">
                    Customer & Attribution
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(activeSelectedLead)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C48E28] hover:text-[#001735] cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> Edit Lead
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#667085] text-[11px] block">Contact Number</span>
                    <a
                      href={`tel:${activeSelectedLead.contactNumber}`}
                      className="font-medium text-[#001735] hover:text-[#C48E28] flex items-center gap-1.5 mt-0.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {activeSelectedLead.contactNumber}
                    </a>
                  </div>

                  <div>
                    <span className="text-[#667085] text-[11px] block">Email Address</span>
                    {activeSelectedLead.email ? (
                      <a
                        href={`mailto:${activeSelectedLead.email}`}
                        className="font-medium text-[#001735] hover:text-[#C48E28] flex items-center gap-1.5 mt-0.5 truncate"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#98A2B3] shrink-0" />
                        <span className="truncate">{activeSelectedLead.email}</span>
                      </a>
                    ) : (
                      <span className="text-[#98A2B3] mt-0.5 block">Not provided</span>
                    )}
                  </div>

                  <div>
                    <span className="text-[#667085] text-[11px] block">Lead Source</span>
                    <span className="font-medium text-[#001735] mt-0.5 inline-block">
                      {activeSelectedLead.leadSource || 'Not specified'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[#667085] text-[11px] block">Assigned Salesperson</span>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-5 h-5 rounded-full bg-[#001735] text-[#F2C66D] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {activeSelectedLead.assignedSalesperson.charAt(0)}
                        </div>
                        <span className="font-semibold text-[#001735] truncate">
                          {activeSelectedLead.assignedSalesperson}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/admin/team')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C48E28] hover:text-[#001735] shrink-0 cursor-pointer"
                      >
                        Team <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    {assignedSalespersonRecord && (
                      <div className="text-[11px] text-[#667085] mt-1 space-y-0.5">
                        <div>{assignedSalespersonRecord.phone}</div>
                        <div className="truncate">{assignedSalespersonRecord.email}</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F0F2F5] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-[#667085] text-[11px] block">Created Date</span>
                    <span className="text-[#001735] font-medium flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {formatDate(activeSelectedLead.createdAt)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[#667085] text-[11px] block">Last Follow-Up</span>
                    <span className="text-[#001735] font-medium flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-[#98A2B3]" />
                      {activeSelectedLead.lastFollowUpAt
                        ? formatDate(activeSelectedLead.lastFollowUpAt)
                        : '—'}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#667085] text-[11px] block">Next Follow-Up</span>
                      {!isEditingFollowUp && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditFollowUpDate(activeSelectedLead.nextFollowUpDate || '');
                            setIsEditingFollowUp(true);
                          }}
                          className="text-[11px] text-[#C48E28] font-semibold hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                    </div>

                    {!isEditingFollowUp ? (
                      <span className="text-[#001735] font-semibold flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3.5 h-3.5 text-[#DDA746]" />
                        {activeSelectedLead.nextFollowUpDate
                          ? formatDate(activeSelectedLead.nextFollowUpDate)
                          : 'Not scheduled'}
                      </span>
                    ) : (
                      <div className="flex items-center gap-1 mt-1">
                        <input
                          type="date"
                          value={editFollowUpDate}
                          onChange={(e) => setEditFollowUpDate(e.target.value)}
                          className="px-2 py-1 text-[11px] border border-[#EAECF0] rounded-lg bg-white text-[#001735] w-full"
                        />
                        <button
                          type="button"
                          onClick={handleSaveFollowUpDate}
                          className="px-2 py-1 text-[11px] bg-[#001735] text-white rounded-lg cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingFollowUp(false)}
                          className="px-1 py-1 text-[11px] text-[#667085] hover:text-[#001735] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Property & System Requirements */}
              <div className="bg-white rounded-2xl p-4 border border-[#EAECF0] space-y-3">
                <span className="text-xs font-semibold text-[#001735] block">
                  Installation Requirements
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-[#F5F6F8] rounded-xl border border-[#EAECF0]">
                    <div className="text-lg font-bold text-[#001735]">
                      {activeSelectedLead.estimatedCapacityKw} kW
                    </div>
                    <div className="text-[11px] text-[#667085] mt-0.5">Estimated Capacity</div>
                  </div>
                  <div className="p-3 bg-[#F5F6F8] rounded-xl border border-[#EAECF0]">
                    <div className="text-sm font-bold text-[#001735] flex items-center justify-center gap-1 h-7">
                      {activeSelectedLead.estimatedValueInr != null &&
                      activeSelectedLead.estimatedValueInr > 0 ? (
                        formatCurrency(activeSelectedLead.estimatedValueInr)
                      ) : (
                        '—'
                      )}
                    </div>
                    <div className="text-[11px] text-[#667085] mt-0.5 inline-flex items-center gap-0.5">
                      <IndianRupee className="w-3 h-3" /> Est. Value (INR)
                    </div>
                  </div>
                  <div className="p-3 bg-[#F5F6F8] rounded-xl border border-[#EAECF0]">
                    <div className="text-sm font-bold text-[#001735] capitalize flex items-center justify-center gap-1.5 h-7">
                      {renderPropertyIcon(activeSelectedLead.propertyType)}
                      {activeSelectedLead.propertyType}
                    </div>
                    <div className="text-[11px] text-[#667085] mt-0.5">
                      {activeSelectedLead.inquiryType || 'Installation Type'}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="text-[#667085] text-[11px] block mb-1">
                    System Requirements & Scope
                  </span>
                  <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#EAECF0] text-xs text-[#475467] leading-relaxed">
                    {activeSelectedLead.requirements || 'No additional scope notes provided.'}
                  </div>
                </div>

                {activeSelectedLead.notes && (
                  <div>
                    <span className="text-[#667085] text-[11px] block mb-1">Notes</span>
                    <div className="p-3 rounded-xl bg-[#FFFDF7] border border-[#F2C66D]/50 text-xs text-[#475467] leading-relaxed">
                      {activeSelectedLead.notes}
                    </div>
                  </div>
                )}

                {activeSelectedLead.additionalRemarks && (
                  <div>
                    <span className="text-[#667085] text-[11px] block mb-1">
                      Additional Remarks
                    </span>
                    <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#EAECF0] text-xs text-[#475467] leading-relaxed">
                      {activeSelectedLead.additionalRemarks}
                    </div>
                  </div>
                )}
              </div>

              {/* Structured Admin Feedback & Salesperson Replies */}
              <div className="bg-white rounded-2xl p-4 border border-[#EAECF0] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-[#DDA746]" />
                    Admin Feedback & Salesperson Replies (
                    {activeSelectedLead.adminFeedback?.length || 0})
                  </div>
                </div>
                <p className="text-[11px] text-[#667085]">
                  Add structured instructions for the assigned salesperson. Replies submitted from the mobile app appear beneath each feedback entry.
                </p>

                <form onSubmit={handleAddAdminFeedback} className="space-y-2">
                  <textarea
                    rows={2}
                    value={adminFeedbackInput}
                    onChange={(e) => {
                      setAdminFeedbackInput(e.target.value);
                      if (adminFeedbackError) setAdminFeedbackError('');
                    }}
                    placeholder="Write feedback or follow-up instructions for the salesperson..."
                    className={cn(
                      'w-full px-3 py-2 text-xs bg-white border rounded-xl text-[#001735] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]',
                      adminFeedbackError ? 'border-[#F04438]' : 'border-[#EAECF0]'
                    )}
                  />
                  {adminFeedbackError && (
                    <p className="text-[11px] text-[#F04438] font-medium">{adminFeedbackError}</p>
                  )}
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={!adminFeedbackInput.trim()}
                      icon={<PlusCircle className="w-3.5 h-3.5" />}
                    >
                      Add Feedback
                    </Button>
                  </div>
                </form>

                {!activeSelectedLead.adminFeedback ||
                activeSelectedLead.adminFeedback.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-[#EAECF0] bg-[#F5F6F8] text-center text-xs text-[#667085]">
                    No admin feedback recorded for this lead yet.
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    {activeSelectedLead.adminFeedback.map((fb) => (
                      <div
                        key={fb.id}
                        className="rounded-xl border border-[#EAECF0] overflow-hidden text-xs"
                      >
                        <div className="p-3 bg-[#F5F6F8] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#001735]">
                              Admin Feedback
                            </span>
                            <span className="text-[10px] text-[#667085]">
                              {formatDateTime(fb.createdAt)}
                            </span>
                          </div>
                          <p className="text-[#172033] leading-relaxed">{fb.message}</p>
                          <span className="text-[10px] text-[#667085] block">
                            By {fb.adminName}
                          </span>
                        </div>

                        <div className="p-3 bg-white border-t border-[#EAECF0] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0369A1]">
                              Salesperson Reply
                            </span>
                            {fb.repliedAt && (
                              <span className="text-[10px] text-[#667085]">
                                {formatDateTime(fb.repliedAt)}
                              </span>
                            )}
                          </div>
                          {fb.salespersonReply ? (
                            <p className="text-[#344054] leading-relaxed">{fb.salespersonReply}</p>
                          ) : (
                            <p className="text-[11px] text-[#98A2B3] italic">
                              No reply yet from salesperson.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Activity Timeline */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#001735] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#DDA746]" />
                  Activity Timeline ({activeSelectedLead.activities?.length || 0})
                </div>

                <form onSubmit={handleAddTimelineNote} className="flex gap-2">
                  <input
                    type="text"
                    value={newNoteInput}
                    onChange={(e) => setNewNoteInput(e.target.value)}
                    placeholder="Add follow-up note or update..."
                    className="flex-1 h-9 px-3 text-xs bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={!newNoteInput.trim()}
                    className="h-9 shrink-0"
                    icon={<PlusCircle className="w-3.5 h-3.5" />}
                  >
                    Add Note
                  </Button>
                </form>

                {!activeSelectedLead.activities || activeSelectedLead.activities.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-[#EAECF0] text-center text-xs text-[#667085]">
                    No past activity history recorded for this lead.
                  </div>
                ) : (
                  <div className="space-y-3 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#EAECF0]">
                    {activeSelectedLead.activities.map((act) => (
                      <div key={act.id} className="relative pl-7 text-xs space-y-1">
                        <div className="absolute left-1.5 top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#DDA746] -translate-x-1/2" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#001735]">{act.title}</span>
                          <span className="text-[10px] text-[#98A2B3] shrink-0">
                            {formatDateTime(act.timestamp)}
                          </span>
                        </div>
                        <p className="text-[#475467] leading-relaxed text-[11px]">{act.description}</p>
                        {act.performedBy && (
                          <span className="text-[10px] text-[#667085] block">
                            By: {act.performedBy}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FB] flex items-center justify-between shrink-0">
              <span className="text-xs text-[#667085]">
                Stage: <strong className="capitalize text-[#001735]">{activeSelectedLead.status.replace(/_/g, ' ')}</strong>
              </span>
              <Button variant="outline" size="sm" onClick={handleCloseLeadDrawer}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Lead Modal */}
      <Modal
        isOpen={isLeadModalOpen}
        onClose={handleCloseLeadModal}
        title={editingLead ? `Edit Lead — ${editingLead.leadNumber}` : 'Add New Lead'}
        description={
          editingLead
            ? 'Update installation enquiry details and follow-up information'
            : 'Create a new solar installation enquiry'
        }
        maxWidth="lg"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={handleCloseLeadModal}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmittingLead}
              onClick={() => handleSubmitLeadForm()}
            >
              {editingLead ? 'Save Changes' : 'Create Lead'}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitLeadForm} className="space-y-4 text-xs" noValidate>
          {formErrors.form && (
            <div className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECACA] text-[#B91C1C] text-xs font-medium">
              {formErrors.form}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Customer Name"
              value={leadForm.customerName}
              onChange={(e) => handleLeadFormChange('customerName', e.target.value)}
              placeholder="e.g. Meenakshi Towers"
              error={formErrors.customerName}
              required
            />
            <Input
              label="Contact Number"
              value={leadForm.contactNumber}
              onChange={(e) => handleLeadFormChange('contactNumber', e.target.value)}
              placeholder="+91 98450 00000"
              error={formErrors.contactNumber}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email Address"
              type="email"
              value={leadForm.email}
              onChange={(e) => handleLeadFormChange('email', e.target.value)}
              placeholder="client@company.com"
              error={formErrors.email}
            />
            <Input
              label="Installation Location"
              value={leadForm.location}
              onChange={(e) => handleLeadFormChange('location', e.target.value)}
              placeholder="e.g. Gachibowli, Hyderabad"
              error={formErrors.location}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Property Type
              </label>
              <select
                value={leadForm.propertyType}
                onChange={(e) => handleLeadFormChange('propertyType', e.target.value)}
                className="w-full h-[42px] px-3 text-sm bg-white border border-[#E4E7EC] rounded-lg text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              >
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {pt.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Capacity (kW)"
              type="number"
              min="1"
              value={leadForm.estimatedCapacityKw}
              onChange={(e) => handleLeadFormChange('estimatedCapacityKw', e.target.value)}
              placeholder="10"
              error={formErrors.estimatedCapacityKw}
              required
            />

            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Lead Source
              </label>
              <select
                value={leadForm.leadSource}
                onChange={(e) => handleLeadFormChange('leadSource', e.target.value)}
                className="w-full h-[42px] px-3 text-sm bg-white border border-[#E4E7EC] rounded-lg text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              >
                {formLeadSources.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Assigned Salesperson <span className="text-[#F04438]">*</span>
              </label>
              <select
                value={leadForm.assignedSalesperson}
                onChange={(e) => handleLeadFormChange('assignedSalesperson', e.target.value)}
                className={cn(
                  'w-full h-[42px] px-3 text-sm bg-white border rounded-lg text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]',
                  formErrors.assignedSalesperson ? 'border-[#F04438]' : 'border-[#E4E7EC]'
                )}
              >
                {availableSalespeople.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
              {formErrors.assignedSalesperson && (
                <p className="text-xs text-[#F04438] mt-1 font-medium">
                  {formErrors.assignedSalesperson}
                </p>
              )}
            </div>

            <Input
              label="Next Follow-Up Date"
              type="date"
              value={leadForm.nextFollowUpDate}
              onChange={(e) => handleLeadFormChange('nextFollowUpDate', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Estimated Value (INR)"
              type="number"
              min="1"
              value={leadForm.estimatedValueInr}
              onChange={(e) => handleLeadFormChange('estimatedValueInr', e.target.value)}
              placeholder="e.g. 650000"
              error={formErrors.estimatedValueInr}
            />
            <Input
              label="Inquiry Type"
              value={leadForm.inquiryType}
              onChange={(e) => handleLeadFormChange('inquiryType', e.target.value)}
              placeholder="e.g. Rooftop Grid-Tie"
            />
          </div>

          <Input
            label="System Requirements"
            value={leadForm.requirements}
            onChange={(e) => handleLeadFormChange('requirements', e.target.value)}
            placeholder="e.g. Rooftop grid-tie solar with net metering"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Notes
              </label>
              <textarea
                rows={2}
                value={leadForm.notes}
                onChange={(e) => handleLeadFormChange('notes', e.target.value)}
                placeholder="Optional site notes or client preferences..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg text-[#001735] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#001735] mb-1.5">
                Additional Remarks
              </label>
              <textarea
                rows={2}
                value={leadForm.additionalRemarks}
                onChange={(e) => handleLeadFormChange('additionalRemarks', e.target.value)}
                placeholder="Optional follow-up or commercial remarks..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg text-[#001735] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Mark Won Confirmation Modal */}
      <Modal
        isOpen={!!wonConfirmLead}
        onClose={() => setWonConfirmLead(null)}
        title="Confirm Deal Won"
        description="Verify commercial proposal execution and client agreement"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setWonConfirmLead(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleConfirmWon}
              className="bg-[#15803D] hover:bg-[#166534] text-white"
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              Confirm Deal Won
            </Button>
          </div>
        }
      >
        {wonConfirmLead && (
          <div className="space-y-3 text-xs text-[#475467]">
            <div className="p-3.5 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-semibold text-xs">Agreement Approved</p>
                <p className="text-[11px] mt-0.5 leading-relaxed">
                  Marking <strong>{wonConfirmLead.customerName}</strong> ({wonConfirmLead.leadNumber}) as <strong>Won</strong> records that the installation agreement for <strong>{wonConfirmLead.estimatedCapacityKw} kW</strong> has been signed.
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Mark Lost Reason Modal */}
      <Modal
        isOpen={!!lostReasonModalLead}
        onClose={() => {
          setLostReasonModalLead(null);
          setLostReasonInput('');
        }}
        title="Record Lost Opportunity Reason"
        description="Document reason for deal loss"
        maxWidth="sm"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLostReasonModalLead(null);
                setLostReasonInput('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmLost}
            >
              Confirm & Mark Lost
            </Button>
          </div>
        }
      >
        {lostReasonModalLead && (
          <div className="space-y-3 text-xs text-[#475467]">
            <p className="leading-relaxed">
              Marking <strong>{lostReasonModalLead.customerName}</strong> ({lostReasonModalLead.leadNumber}) as Lost. Enter an optional reason:
            </p>
            <textarea
              value={lostReasonInput}
              onChange={(e) => setLostReasonInput(e.target.value)}
              placeholder="e.g. Budget constraints, project postponed, selected competitor..."
              rows={3}
              className="w-full px-3 py-2 text-xs bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]"
            />
          </div>
        )}
      </Modal>
    </div>
  );
};
