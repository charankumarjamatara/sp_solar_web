import { useContext } from 'react';
import { TicketContext } from './ticket-context';
import type { TicketContextType } from './ticket-context';

export const useTickets = (): TicketContextType => {
  const context = useContext(TicketContext);
  if (!context) {
    throw new Error('useTickets must be used within a TicketProvider');
  }
  return context;
};
