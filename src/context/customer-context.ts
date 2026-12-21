import { createContext } from 'react';
import type {
  AdminCustomer,
  CustomerAddress,
  SolarInstallation,
  Ticket,
  DemoLoginDetails,
} from '../types';

export interface AddCustomerInput {
  name: string;
  email: string;
  phoneNumber: string;
  address: CustomerAddress;
  avatarUrl?: string;
}

export interface UpdateCustomerInput {
  name?: string;
  email?: string;
  phoneNumber?: string;
  address?: CustomerAddress;
  avatarUrl?: string;
  demoLogin?: DemoLoginDetails;
}

export type AddInstallationInput = Omit<SolarInstallation, 'id' | 'customerId'>;
export type UpdateInstallationInput = Partial<Omit<SolarInstallation, 'id' | 'customerId'>>;

export interface CustomerContextType {
  customers: AdminCustomer[];
  installations: SolarInstallation[];
  getCustomerById: (customerId: string) => AdminCustomer | undefined;
  getCustomerTickets: (customerId: string) => Ticket[];
  getCustomerInstallations: (customerId: string) => SolarInstallation[];
  addCustomer: (data: AddCustomerInput) => {
    success: boolean;
    message: string;
    customer?: AdminCustomer;
  };
  updateCustomer: (
    customerId: string,
    updates: UpdateCustomerInput
  ) => {
    success: boolean;
    message: string;
    customer?: AdminCustomer;
  };
  addInstallation: (
    customerId: string,
    data: AddInstallationInput
  ) => {
    success: boolean;
    message: string;
    installation?: SolarInstallation;
  };
  updateInstallation: (
    installationId: string,
    updates: UpdateInstallationInput
  ) => {
    success: boolean;
    message: string;
    installation?: SolarInstallation;
  };
}

export const CustomerContext = createContext<CustomerContextType | undefined>(undefined);
