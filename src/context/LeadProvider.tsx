import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type { Lead, LeadStatus, LeadActivity, LeadAdminFeedback } from '../types';
import { MOCK_LEADS } from '../mock/data';
import { LeadContext } from './lead-context';

const LEADS_STORAGE_KEY = 'sp_solar_leads_state';

function hydrateLead(lead: Lead): Lead {
  return {
    ...lead,
    activities: lead.activities || [],
    adminFeedback: lead.adminFeedback || [],
  };
}

export const LeadProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [leads, setLeads] = useState<Lead[]>(() => {
    try {
      const stored = sessionStorage.getItem(LEADS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Lead[];
        if (Array.isArray(parsed)) return parsed.map(hydrateLead);
      }
    } catch {
      // Fallback
    }
    return MOCK_LEADS.map(hydrateLead);
  });

  const saveLeads = (updated: Lead[]) => {
    setLeads(updated);
    try {
      sessionStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  const addLead = (leadData: Omit<Lead, 'id' | 'createdAt' | 'leadNumber'> & { leadNumber?: string }) => {
    const existingNumbers = leads
      .map((l) => {
        const match = l.leadNumber.match(/LD-(\d+)/i);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => !isNaN(n));
    const nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 101;
    const leadNumber = leadData.leadNumber || `LD-${nextNumber}`;

    const now = new Date().toISOString();
    const newLead: Lead = {
      ...leadData,
      id: `lead_${Date.now()}`,
      leadNumber,
      createdAt: now,
      updatedAt: now,
      status: leadData.status || 'new',
      activities: [
        {
          id: `act_${Date.now()}`,
          type: 'status_change',
          title: 'Lead Created',
          description: `Lead created by ${leadData.assignedSalesperson || 'Sales representative'}.`,
          timestamp: now,
          performedBy: leadData.assignedSalesperson || 'Sales representative',
        },
        ...(leadData.activities || []),
      ],
    };

    const updated = [newLead, ...leads];
    saveLeads(updated);

    return {
      success: true,
      message: `Lead ${newLead.leadNumber} created successfully.`,
      lead: newLead,
    };
  };

  const updateLead = (leadId: string, updates: Partial<Lead>) => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) {
      return { success: false, message: 'Lead not found.' };
    }

    const now = new Date().toISOString();
    let updatedActivities = targetLead.activities || [];

    if (updates.notes && updates.notes !== targetLead.notes) {
      updatedActivities = [
        {
          id: `act_${Date.now()}`,
          type: 'note',
          title: 'Lead Note Appended',
          description: updates.notes,
          timestamp: now,
          performedBy: updates.assignedSalesperson || targetLead.assignedSalesperson,
        },
        ...updatedActivities,
      ];
    }

    const updatedLead: Lead = {
      ...targetLead,
      ...updates,
      id: targetLead.id,
      leadNumber: targetLead.leadNumber,
      createdAt: targetLead.createdAt,
      updatedAt: now,
      activities: updatedActivities,
    };

    const updated = leads.map((l) => (l.id === leadId ? updatedLead : l));
    saveLeads(updated);

    return {
      success: true,
      message: `Lead ${targetLead.leadNumber} updated successfully.`,
      lead: updatedLead,
    };
  };

  const updateLeadStatus = (
    leadId: string,
    status: LeadStatus,
    lostReason?: string,
    note?: string,
    performedBy?: string
  ) => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) {
      return { success: false, message: 'Lead not found.' };
    }

    const readableStatus = status.replace(/_/g, ' ');
    const now = new Date().toISOString();
    const newActivity: LeadActivity = {
      id: `act_${Date.now()}`,
      type: 'status_change',
      title: `Status Updated to ${readableStatus.charAt(0).toUpperCase() + readableStatus.slice(1)}`,
      description:
        status === 'lost' && lostReason
          ? `Reason: ${lostReason}`
          : note || `Lead pipeline status progressed to ${readableStatus}.`,
      timestamp: now,
      performedBy: performedBy || 'Sales Operations',
    };

    const updated = leads.map((lead) => {
      if (lead.id === leadId) {
        return {
          ...lead,
          status,
          updatedAt: now,
          lostReason: status === 'lost' ? lostReason || lead.lostReason : undefined,
          activities: [newActivity, ...(lead.activities || [])],
        };
      }
      return lead;
    });

    saveLeads(updated);

    return {
      success: true,
      message: `Lead ${targetLead.leadNumber} (${targetLead.customerName}) status updated to ${readableStatus}.`,
    };
  };

  const addLeadActivity = (
    leadId: string,
    activity: Omit<LeadActivity, 'id' | 'timestamp'>
  ) => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) {
      return { success: false, message: 'Lead not found.' };
    }

    const now = new Date().toISOString();
    const newActivity: LeadActivity = {
      ...activity,
      id: `act_${Date.now()}`,
      timestamp: now,
    };

    const updated = leads.map((lead) => {
      if (lead.id === leadId) {
        return {
          ...lead,
          updatedAt: now,
          activities: [newActivity, ...(lead.activities || [])],
        };
      }
      return lead;
    });

    saveLeads(updated);

    return {
      success: true,
      message: 'New activity log recorded.',
    };
  };

  const updateLeadFollowUp = (
    leadId: string,
    followUpDate: string,
    note?: string,
    performedBy?: string
  ) => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) {
      return { success: false, message: 'Lead not found.' };
    }

    const now = new Date().toISOString();
    let updatedActivities = targetLead.activities || [];

    if (note && note.trim()) {
      updatedActivities = [
        {
          id: `act_${Date.now()}`,
          type: 'contact',
          title: `Follow-up Scheduled for ${followUpDate}`,
          description: note.trim(),
          timestamp: now,
          performedBy: performedBy || targetLead.assignedSalesperson || 'Sales representative',
        },
        ...updatedActivities,
      ];
    }

    const updated = leads.map((lead) => {
      if (lead.id === leadId) {
        return {
          ...lead,
          nextFollowUpDate: followUpDate,
          updatedAt: now,
          activities: updatedActivities,
        };
      }
      return lead;
    });

    saveLeads(updated);

    return {
      success: true,
      message: `Next follow-up date updated for ${targetLead.leadNumber}.`,
    };
  };

  const addLeadFeedback = (
    leadId: string,
    message: string,
    adminName = 'Operations Admin'
  ) => {
    const trimmed = message.trim();
    if (!trimmed) {
      return { success: false, message: 'Feedback note cannot be empty.' };
    }

    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) {
      return { success: false, message: 'Lead not found.' };
    }

    const now = new Date().toISOString();
    const entry: LeadAdminFeedback = {
      id: `af_${Date.now()}`,
      message: trimmed,
      createdAt: now,
      adminName,
      isRead: false,
    };

    const updated = leads.map((lead) =>
      lead.id === leadId
        ? {
            ...lead,
            updatedAt: now,
            adminFeedback: [entry, ...(lead.adminFeedback || [])],
            activities: [
              {
                id: `act_${Date.now()}`,
                type: 'note' as const,
                title: 'Admin Feedback Added',
                description: trimmed,
                timestamp: now,
                performedBy: adminName,
              },
              ...(lead.activities || []),
            ],
          }
        : lead
    );

    saveLeads(updated);
    return {
      success: true,
      message: `Feedback added to ${targetLead.leadNumber}.`,
    };
  };

  const replyToLeadFeedback = (leadId: string, feedbackId: string, reply: string) => {
    const trimmed = reply.trim();
    if (!trimmed) {
      return { success: false, message: 'Reply cannot be empty.' };
    }

    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) {
      return { success: false, message: 'Lead not found.' };
    }

    const now = new Date().toISOString();
    const updated = leads.map((lead) => {
      if (lead.id !== leadId) return lead;
      return {
        ...lead,
        updatedAt: now,
        adminFeedback: (lead.adminFeedback || []).map((fb) =>
          fb.id === feedbackId
            ? { ...fb, salespersonReply: trimmed, repliedAt: now, isRead: true }
            : fb
        ),
      };
    });

    saveLeads(updated);
    return {
      success: true,
      message: `Reply recorded on ${targetLead.leadNumber}.`,
    };
  };

  return (
    <LeadContext.Provider
      value={{
        leads,
        addLead,
        updateLead,
        updateLeadStatus,
        addLeadActivity,
        updateLeadFollowUp,
        addLeadFeedback,
        replyToLeadFeedback,
      }}
    >
      {children}
    </LeadContext.Provider>
  );
};
