import { createContext } from 'react';
import type { Ticket, TechnicianSummary, TechnicianAvailability } from '../types';

export interface TicketContextType {
  tickets: Ticket[];
  technicians: TechnicianSummary[];
  assignTechnician: (ticketId: string, technicianName: string) => { success: boolean; message: string };
  approveAndResolve: (ticketId: string) => { success: boolean; message: string };
  requestFurtherWork: (ticketId: string, reason: string) => { success: boolean; message: string };
  addTicket: (ticketData: Partial<Ticket>) => { success: boolean; message: string; ticket: Ticket };
  addTechnician: (techData: Omit<TechnicianSummary, 'id' | 'activeTicketsCount' | 'completedTicketsCount'>) => {
    success: boolean;
    message: string;
    technician?: TechnicianSummary;
  };
  updateTechnicianAvailability: (
    techId: string,
    status: TechnicianAvailability
  ) => { success: boolean; message: string };
  updateTechnician: (
    techId: string,
    updates: Partial<TechnicianSummary>
  ) => { success: boolean; message: string; technician?: TechnicianSummary };
  startJob: (ticketId: string) => { success: boolean; message: string };
  submitRepairWork: (
    ticketId: string,
    evidence: import('../types').RepairEvidence
  ) => { success: boolean; message: string };
  updateRepairDraft: (
    ticketId: string,
    evidence: Partial<import('../types').RepairEvidence>
  ) => { success: boolean; message: string };
  closeTicket: (
    ticketId: string,
    note?: string
  ) => { success: boolean; message: string };
  addTicketUpdate: (
    ticketId: string,
    update: Omit<import('../types').TicketStatusUpdate, 'id' | 'timestamp'>
  ) => { success: boolean; message: string };
  addTicketFeedback: (
    ticketId: string,
    feedback: Omit<import('../types').TicketFeedback, 'id' | 'ticketId' | 'createdAt'>
  ) => { success: boolean; message: string };
}

export const TicketContext = createContext<TicketContextType | undefined>(undefined);

