import { useContext } from 'react';
import { MessageContext } from './message-context';
import type { MessageContextType } from './message-context';

export const useMessages = (): MessageContextType => {
  const context = useContext(MessageContext);
  if (!context) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
};
