import { createContext } from 'react';
import type { Lead, LeadStatus, LeadActivity } from '../types';

export interface LeadContextType {
  leads: Lead[];
  addLead: (leadData: Omit<Lead, 'id' | 'createdAt' | 'leadNumber'> & { leadNumber?: string }) => {
    success: boolean;
    message: string;
    lead: Lead;
  };
  updateLead: (
    leadId: string,
    updates: Partial<Lead>
  ) => { success: boolean; message: string; lead?: Lead };
  updateLeadStatus: (
    leadId: string,
    status: LeadStatus,
    lostReason?: string,
    note?: string,
    performedBy?: string
  ) => { success: boolean; message: string };
  addLeadActivity: (
    leadId: string,
    activity: Omit<LeadActivity, 'id' | 'timestamp'>
  ) => { success: boolean; message: string };
  updateLeadFollowUp: (
    leadId: string,
    followUpDate: string,
    note?: string,
    performedBy?: string
  ) => { success: boolean; message: string };
  addLeadFeedback: (
    leadId: string,
    message: string,
    adminName?: string
  ) => { success: boolean; message: string };
  replyToLeadFeedback: (
    leadId: string,
    feedbackId: string,
    reply: string
  ) => { success: boolean; message: string };
}

export const LeadContext = createContext<LeadContextType | undefined>(undefined);
