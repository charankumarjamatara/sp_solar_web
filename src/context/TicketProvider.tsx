import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type {
  Ticket,
  TechnicianSummary,
  TechnicianAvailability,
  TicketStatusUpdate,
  TicketFeedback,
} from '../types';
import { MOCK_TICKETS, MOCK_TECHNICIANS, MOCK_CUSTOMERS, MOCK_INSTALLATIONS } from '../mock/data';
import { TicketContext } from './ticket-context';

const TICKETS_STORAGE_KEY = 'sp_solar_tickets_state';
const TECHNICIANS_STORAGE_KEY = 'sp_solar_technicians_state';

function hydrateTicket(ticket: Ticket): Ticket {
  // Backfill customerId and installationId safely for legacy sessionStorage records
  let customerId = ticket.customerId;
  let installationId = ticket.installationId;
  let installationName = ticket.installationName;

  if (!customerId) {
    const matchedCustomer = MOCK_CUSTOMERS.find(
      (c) =>
        c.name.toLowerCase() === ticket.customerName.toLowerCase() ||
        c.phoneNumber.replace(/\s+/g, '') === ticket.customerPhone.replace(/\s+/g, '')
    );
    if (matchedCustomer) {
      customerId = matchedCustomer.id;
    }
  }

  if (customerId && !installationId) {
    const matchedInst = MOCK_INSTALLATIONS.find((i) => i.customerId === customerId);
    if (matchedInst) {
      installationId = matchedInst.id;
      installationName = matchedInst.systemName;
    }
  }

  return {
    ...ticket,
    customerId,
    installationId,
    installationName,
    images: ticket.images || [],
    updates: ticket.updates || [],
    resolution: ticket.resolution ?? null,
    feedback: ticket.feedback ?? null,
  };
}

export const TicketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [tickets, setTickets] = useState<Ticket[]>(() => {
    try {
      const stored = sessionStorage.getItem(TICKETS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Ticket[];
        if (Array.isArray(parsed)) {
          return parsed.map(hydrateTicket);
        }
      }
    } catch {
      // Fallback
    }
    return MOCK_TICKETS.map(hydrateTicket);
  });

  const [baseTechnicians, setBaseTechnicians] = useState<TechnicianSummary[]>(() => {
    try {
      const stored = sessionStorage.getItem(TECHNICIANS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as TechnicianSummary[];
        if (Array.isArray(parsed)) {
          return parsed.map((t) => ({
            ...t,
            maxCapacity: t.maxCapacity ?? 5,
            avgResolutionHours: t.avgResolutionHours ?? 4.2,
            rating: t.rating ?? 4.7,
          }));
        }
      }
    } catch {
      // Fallback
    }
    return MOCK_TECHNICIANS.map((t) => ({
      ...t,
      maxCapacity: t.maxCapacity ?? 5,
      avgResolutionHours: t.avgResolutionHours ?? 4.2,
      rating: t.rating ?? 4.7,
    }));
  });

  const saveTickets = (updated: Ticket[]) => {
    setTickets(updated);
    try {
      sessionStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  const saveTechnicians = (updated: TechnicianSummary[]) => {
    setBaseTechnicians(updated);
    try {
      sessionStorage.setItem(TECHNICIANS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  // Derive technician active ticket counts live from current tickets
  const technicians: TechnicianSummary[] = baseTechnicians.map((tech) => {
    const liveActiveCount = tickets.filter(
      (t) =>
        t.assignedTechnician === tech.name &&
        t.status !== 'resolved' &&
        t.status !== 'closed' &&
        t.status !== 'cancelled'
    ).length;
    return {
      ...tech,
      activeTicketsCount: liveActiveCount,
    };
  });

  const addTechnician = (
    techData: Omit<TechnicianSummary, 'id' | 'activeTicketsCount' | 'completedTicketsCount'>
  ) => {
    const normalizedPhone = techData.phone.replace(/\s+/g, '');
    const normalizedEmail = (techData.email || '').trim().toLowerCase();

    const isDuplicate = baseTechnicians.some((tech) => {
      const p = tech.phone.replace(/\s+/g, '');
      const e = (tech.email || '').trim().toLowerCase();
      if (p === normalizedPhone) return true;
      if (normalizedEmail && e && e === normalizedEmail) return true;
      return false;
    });

    if (isDuplicate) {
      return {
        success: false,
        message: 'A technician with this contact number or email address is already registered.',
      };
    }

    const nextSeq = baseTechnicians.length + 1;
    const newTech: TechnicianSummary = {
      id: `tech_${Date.now()}`,
      employeeId: techData.employeeId || `EMP-TC-${String(nextSeq).padStart(3, '0')}`,
      name: techData.name.trim(),
      phone: techData.phone.trim(),
      email: techData.email?.trim() || `${techData.name.toLowerCase().replace(/\s+/g, '.')}@spsolar.in`,
      zone: techData.zone,
      skills: techData.skills || ['Solar Panel'],
      status: techData.status || 'available',
      employmentStatus: techData.employmentStatus || 'active',
      activeTicketsCount: 0,
      completedTicketsCount: 0,
    };

    const updated = [...baseTechnicians, newTech];
    saveTechnicians(updated);

    return {
      success: true,
      message: `Technician ${newTech.name} successfully registered.`,
      technician: newTech,
    };
  };

  const updateTechnicianAvailability = (techId: string, status: TechnicianAvailability) => {
    const target = baseTechnicians.find((t) => t.id === techId);
    if (!target) {
      return { success: false, message: 'Technician not found.' };
    }

    const updated = baseTechnicians.map((t) => (t.id === techId ? { ...t, status } : t));
    saveTechnicians(updated);

    return {
      success: true,
      message: `Availability for ${target.name} updated to ${status}.`,
    };
  };

  const updateTechnician = (techId: string, updates: Partial<TechnicianSummary>) => {
    const target = baseTechnicians.find((t) => t.id === techId);
    if (!target) {
      return { success: false, message: 'Technician not found.' };
    }

    const updated = baseTechnicians.map((t) => (t.id === techId ? { ...t, ...updates } : t));
    saveTechnicians(updated);

    return {
      success: true,
      message: `Technician record for ${updates.name || target.name} updated successfully.`,
      technician: { ...target, ...updates },
    };
  };

  const assignTechnician = (ticketId: string, technicianName: string) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found' };
    }

    const today = new Date().toISOString().split('T')[0];
    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        const nextStatus = t.status === 'open' ? 'assigned' : t.status;
        return {
          ...t,
          assignedTechnician: technicianName,
          assignedDate: today,
          status: nextStatus,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    saveTickets(updated);
    return {
      success: true,
      message: `Technician ${technicianName} successfully assigned to ${targetTicket.ticketNumber}.`,
    };
  };

  const approveAndResolve = (ticketId: string) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found' };
    }

    const today = new Date().toISOString().split('T')[0];
    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: 'resolved' as const,
          updatedAt: new Date().toISOString(),
          repairEvidence: {
            ...t.repairEvidence,
            completionDate: today,
          },
        };
      }
      return t;
    });

    saveTickets(updated);
    return {
      success: true,
      message: `Repair on ${targetTicket.ticketNumber} approved and marked as Resolved.`,
    };
  };

  const requestFurtherWork = (ticketId: string, reason: string) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found' };
    }

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: 'in_progress' as const,
          updatedAt: new Date().toISOString(),
          repairEvidence: {
            ...t.repairEvidence,
            reviewNotes: reason,
          },
        };
      }
      return t;
    });

    saveTickets(updated);
    return {
      success: true,
      message: `Follow-up work requested for ${targetTicket.ticketNumber}. Status updated to In Progress.`,
    };
  };

  const addTicket = (ticketData: Partial<Ticket>) => {
    const nextNumber = `T-${String(tickets.length + 1).padStart(3, '0')}`;
    const newTicket: Ticket = {
      id: `tkt_${Date.now()}`,
      ticketNumber: nextNumber,
      title: ticketData.title || ticketData.issue || 'Service Request',
      issue: ticketData.issue || ticketData.title || 'General Service',
      category: ticketData.category || 'Solar Panel',
      customerName: ticketData.customerName || 'Walk-in Client',
      customerPhone: ticketData.customerPhone || '+91 98450 00000',
      address: ticketData.address || 'Hyderabad',
      priority: ticketData.priority || 'medium',
      status: 'open',
      assignedTechnician: 'Unassigned',
      systemCapacityKw: ticketData.systemCapacityKw || 10,
      description: ticketData.description || 'Service ticket raised via central portal.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveTickets([newTicket, ...tickets]);
    return {
      success: true,
      message: `Ticket ${newTicket.ticketNumber} created successfully.`,
      ticket: newTicket,
    };
  };

  const startJob = (ticketId: string) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found.' };
    }

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: 'in_progress' as const,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    saveTickets(updated);
    return {
      success: true,
      message: `Work started on ${targetTicket.ticketNumber}. Status updated to In Progress.`,
    };
  };

  const submitRepairWork = (ticketId: string, evidence: import('../types').RepairEvidence) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found.' };
    }

    const now = new Date().toISOString();
    const today = now.split('T')[0];

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: 'awaiting_review' as const,
          updatedAt: now,
          repairEvidence: {
            ...t.repairEvidence,
            ...evidence,
            completionDate: today,
            submittedAt: now,
          },
        };
      }
      return t;
    });

    saveTickets(updated);
    return {
      success: true,
      message: `Repair work for ${targetTicket.ticketNumber} submitted for admin review.`,
    };
  };

  const updateRepairDraft = (ticketId: string, evidence: Partial<import('../types').RepairEvidence>) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found.' };
    }

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          updatedAt: new Date().toISOString(),
          repairEvidence: {
            ...t.repairEvidence,
            ...evidence,
          },
        };
      }
      return t;
    });

    saveTickets(updated);
    return {
      success: true,
      message: `Draft repair notes saved for ${targetTicket.ticketNumber}.`,
    };
  };

  const closeTicket = (ticketId: string, note?: string) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found.' };
    }

    const now = new Date().toISOString();
    const updateEntry: TicketStatusUpdate = {
      id: `upd_${Date.now()}`,
      title: 'Ticket Closed',
      message: note?.trim() || 'Ticket verified and closed by Admin.',
      timestamp: now,
    };

    const updated = tickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status: 'closed' as const,
            closedAt: now,
            updatedAt: now,
            updates: [...(t.updates || []), updateEntry],
          }
        : t
    );

    saveTickets(updated);
    return {
      success: true,
      message: `Ticket ${targetTicket.ticketNumber} has been closed.`,
    };
  };

  const addTicketUpdate = (
    ticketId: string,
    update: Omit<TicketStatusUpdate, 'id' | 'timestamp'>
  ) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found.' };
    }

    const now = new Date().toISOString();
    const entry: TicketStatusUpdate = {
      ...update,
      id: `upd_${Date.now()}`,
      timestamp: now,
    };

    const updated = tickets.map((t) =>
      t.id === ticketId
        ? { ...t, updatedAt: now, updates: [...(t.updates || []), entry] }
        : t
    );

    saveTickets(updated);
    return {
      success: true,
      message: `Update added to ${targetTicket.ticketNumber}.`,
    };
  };

  const addTicketFeedback = (
    ticketId: string,
    feedbackData: Omit<TicketFeedback, 'id' | 'ticketId' | 'createdAt'>
  ) => {
    const targetTicket = tickets.find((t) => t.id === ticketId);
    if (!targetTicket) {
      return { success: false, message: 'Ticket not found.' };
    }

    const now = new Date().toISOString();
    const feedback: TicketFeedback = {
      ...feedbackData,
      id: `fb_${Date.now()}`,
      ticketId,
      createdAt: now,
    };

    const updated = tickets.map((t) =>
      t.id === ticketId ? { ...t, feedback, updatedAt: now } : t
    );

    saveTickets(updated);
    return {
      success: true,
      message: `Feedback recorded for ${targetTicket.ticketNumber}.`,
    };
  };

  return (
    <TicketContext.Provider
      value={{
        tickets,
        technicians,
        assignTechnician,
        approveAndResolve,
        requestFurtherWork,
        addTicket,
        addTechnician,
        updateTechnicianAvailability,
        updateTechnician,
        startJob,
        submitRepairWork,
        updateRepairDraft,
        closeTicket,
        addTicketUpdate,
        addTicketFeedback,
      }}
    >
      {children}
    </TicketContext.Provider>
  );
};
