import { createContext } from 'react';
import type { ReportItem } from '../types';

export interface ReportContextType {
  reports: ReportItem[];
  approveReport: (
    reportId: string,
    reviewerName?: string
  ) => { success: boolean; message: string };
  requestChanges: (
    reportId: string,
    feedback: string,
    reviewerName?: string
  ) => { success: boolean; message: string };
  addReport: (
    report: Omit<ReportItem, 'id'>
  ) => { success: boolean; message: string; report: ReportItem };
  updateReport: (
    reportId: string,
    updates: Partial<ReportItem>
  ) => { success: boolean; message: string; report?: ReportItem };
}

export const ReportContext = createContext<ReportContextType | undefined>(undefined);
