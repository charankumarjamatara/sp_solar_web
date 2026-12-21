import { useContext } from 'react';
import { CustomerContext } from './customer-context';
import type { CustomerContextType } from './customer-context';

export const useCustomers = (): CustomerContextType => {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomers must be used within a CustomerProvider');
  }
  return context;
};
