import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type { ReportItem } from '../types';
import { MOCK_REPORTS } from '../mock/data';
import { ReportContext } from './report-context';

const REPORTS_STORAGE_KEY = 'sp_solar_reports_state';

function hydrateReport(report: ReportItem): ReportItem {
  return {
    ...report,
    activities: report.activities || [],
    attachedImages: report.attachedImages || [],
    attachments: report.attachments || [],
    relatedTicketIds: report.relatedTicketIds || [],
    relatedLeadIds: report.relatedLeadIds || [],
  };
}

export const ReportProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [reports, setReports] = useState<ReportItem[]>(() => {
    try {
      const stored = sessionStorage.getItem(REPORTS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ReportItem[];
        if (Array.isArray(parsed)) return parsed.map(hydrateReport);
      }
    } catch {
      // Fallback
    }
    return MOCK_REPORTS.map(hydrateReport);
  });

  const saveReports = (updated: ReportItem[]) => {
    setReports(updated);
    try {
      sessionStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  const approveReport = (reportId: string, reviewerName = 'Rajesh Sharma (Admin)') => {
    const targetReport = reports.find((r) => r.id === reportId);
    if (!targetReport) {
      return { success: false, message: 'Report not found.' };
    }

    if (targetReport.status === 'approved') {
      return { success: false, message: 'This report has already been approved.' };
    }

    const updated = reports.map((r) => {
      if (r.id === reportId) {
        return {
          ...r,
          status: 'approved' as const,
          reviewDetails: {
            reviewedBy: reviewerName,
            reviewedAt: new Date().toISOString(),
            decision: 'approved' as const,
            feedback: 'Daily activity report reviewed and approved by operations.',
          },
        };
      }
      return r;
    });

    saveReports(updated);

    return {
      success: true,
      message: `Report ${targetReport.reportCode} by ${targetReport.employeeName} has been approved.`,
    };
  };

  const requestChanges = (
    reportId: string,
    feedback: string,
    reviewerName = 'Rajesh Sharma (Admin)'
  ) => {
    const targetReport = reports.find((r) => r.id === reportId);
    if (!targetReport) {
      return { success: false, message: 'Report not found.' };
    }

    if (!feedback.trim()) {
      return { success: false, message: 'Review feedback is required when requesting changes.' };
    }

    const updated = reports.map((r) => {
      if (r.id === reportId) {
        return {
          ...r,
          status: 'changes_requested' as const,
          reviewDetails: {
            reviewedBy: reviewerName,
            reviewedAt: new Date().toISOString(),
            decision: 'changes_requested' as const,
            feedback: feedback.trim(),
          },
        };
      }
      return r;
    });

    saveReports(updated);

    return {
      success: true,
      message: `Changes requested for ${targetReport.reportCode}. Feedback sent to ${targetReport.employeeName}.`,
    };
  };

  const addReport = (reportData: Omit<ReportItem, 'id'>) => {
    const newReport: ReportItem = {
      ...reportData,
      id: `rep_${Date.now()}`,
    };

    const updated = [newReport, ...reports];
    saveReports(updated);

    return {
      success: true,
      message: `Report ${newReport.reportCode} submitted successfully.`,
      report: newReport,
    };
  };

  const updateReport = (reportId: string, updates: Partial<ReportItem>) => {
    const targetReport = reports.find((r) => r.id === reportId);
    if (!targetReport) {
      return { success: false, message: 'Report not found.' };
    }

    const updated = reports.map((r) => {
      if (r.id === reportId) {
        return {
          ...r,
          ...updates,
        };
      }
      return r;
    });

    saveReports(updated);

    return {
      success: true,
      message: `Report ${targetReport.reportCode} updated successfully.`,
      report: { ...targetReport, ...updates },
    };
  };

  return (
    <ReportContext.Provider
      value={{
        reports,
        approveReport,
        requestChanges,
        addReport,
        updateReport,
      }}
    >
      {children}
    </ReportContext.Provider>
  );
};
