import { useContext } from 'react';
import { ReportContext } from './report-context';
import type { ReportContextType } from './report-context';

export const useReports = (): ReportContextType => {
  const context = useContext(ReportContext);
  if (!context) {
    throw new Error('useReports must be used within a ReportProvider');
  }
  return context;
};
