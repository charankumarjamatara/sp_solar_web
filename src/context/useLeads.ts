import { useContext } from 'react';
import { LeadContext } from './lead-context';
import type { LeadContextType } from './lead-context';

export const useLeads = (): LeadContextType => {
  const context = useContext(LeadContext);
  if (!context) {
    throw new Error('useLeads must be used within a LeadProvider');
  }
  return context;
};
