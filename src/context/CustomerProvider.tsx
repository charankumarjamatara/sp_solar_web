import React, { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminCustomer, Customer, SolarInstallation, Ticket } from '../types';
import { MOCK_CUSTOMERS, MOCK_INSTALLATIONS } from '../mock/customers';
import { useTickets } from './useTickets';
import { CustomerContext } from './customer-context';
import type {
  AddCustomerInput,
  UpdateCustomerInput,
  AddInstallationInput,
  UpdateInstallationInput,
} from './customer-context';

const CUSTOMERS_STORAGE_KEY = 'sp_solar_customers_state';
const INSTALLATIONS_STORAGE_KEY = 'sp_solar_installations_state';

const OPEN_STATUSES = new Set(['open', 'pending_approval', 'assigned', 'in_progress', 'awaiting_review']);

export const CustomerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { tickets } = useTickets();

  const [baseCustomers, setBaseCustomers] = useState<Customer[]>(() => {
    try {
      const stored = sessionStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Customer[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to mock seed
    }
    return MOCK_CUSTOMERS;
  });

  const [installations, setInstallations] = useState<SolarInstallation[]>(() => {
    try {
      const stored = sessionStorage.getItem(INSTALLATIONS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SolarInstallation[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to mock seed
    }
    return MOCK_INSTALLATIONS;
  });

  const saveCustomers = (updated: Customer[]) => {
    setBaseCustomers(updated);
    try {
      sessionStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  const saveInstallations = (updated: SolarInstallation[]) => {
    setInstallations(updated);
    try {
      sessionStorage.setItem(INSTALLATIONS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  const getCustomerTickets = (customerId: string): Ticket[] => {
    const customer = baseCustomers.find((c) => c.id === customerId);
    return tickets
      .filter((t) => {
        if (t.customerId && t.customerId === customerId) return true;
        // Fallback match for legacy stored tickets without customerId
        if (!t.customerId && customer) {
          return (
            t.customerName.toLowerCase() === customer.name.toLowerCase() ||
            t.customerPhone.replace(/\s+/g, '') === customer.phoneNumber.replace(/\s+/g, '')
          );
        }
        return false;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  };

  const getCustomerInstallations = (customerId: string): SolarInstallation[] => {
    return installations.filter((inst) => inst.customerId === customerId);
  };

  // Derive AdminCustomer summaries dynamically from installations and tickets
  const customers: AdminCustomer[] = useMemo(() => {
    return baseCustomers.map((customer) => {
      const custInstallations = installations.filter((inst) => inst.customerId === customer.id);
      const custTickets = tickets.filter((t) => {
        if (t.customerId && t.customerId === customer.id) return true;
        if (!t.customerId) {
          return (
            t.customerName.toLowerCase() === customer.name.toLowerCase() ||
            t.customerPhone.replace(/\s+/g, '') === customer.phoneNumber.replace(/\s+/g, '')
          );
        }
        return false;
      });

      const openTicketsCount = custTickets.filter((t) => OPEN_STATUSES.has(t.status)).length;
      const latestTicket = [...custTickets].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )[0];

      const totalCapacityKw = custInstallations.reduce((sum, inst) => sum + inst.capacityKw, 0);
      const primaryInstallation = custInstallations[0];

      return {
        ...customer,
        installations: custInstallations,
        totalTickets: custTickets.length,
        openTicketsCount,
        lastServiceDate: latestTicket?.updatedAt,
        totalCapacityKw,
        primaryInstallation,
        systemStatus: primaryInstallation?.status,
      };
    });
  }, [baseCustomers, installations, tickets]);

  const getCustomerById = (customerId: string): AdminCustomer | undefined => {
    return customers.find((c) => c.id === customerId);
  };

  const addCustomer = (data: AddCustomerInput) => {
    const cleanPhone = data.phoneNumber.replace(/[\s\-+()]/g, '');
    const cleanEmail = data.email.trim().toLowerCase();

    const duplicate = baseCustomers.find((c) => {
      const p = c.phoneNumber.replace(/[\s\-+()]/g, '');
      const e = c.email.trim().toLowerCase();
      return (cleanPhone && p === cleanPhone) || (cleanEmail && e === cleanEmail);
    });

    if (duplicate) {
      return {
        success: false,
        message: 'A customer with this phone number or email address already exists.',
      };
    }

    const newCustomer: Customer = {
      id: `cus_${Date.now()}`,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phoneNumber: data.phoneNumber.trim(),
      address: data.address,
      avatarUrl: data.avatarUrl,
      createdAt: new Date().toISOString(),
    };

    saveCustomers([newCustomer, ...baseCustomers]);

    return {
      success: true,
      message: `Customer ${newCustomer.name} added successfully.`,
      customer: {
        ...newCustomer,
        installations: [],
        totalTickets: 0,
        openTicketsCount: 0,
        totalCapacityKw: 0,
      },
    };
  };

  const updateCustomer = (customerId: string, updates: UpdateCustomerInput) => {
    const target = baseCustomers.find((c) => c.id === customerId);
    if (!target) {
      return { success: false, message: 'Customer not found.' };
    }

    const updated = baseCustomers.map((c) =>
      c.id === customerId ? { ...c, ...updates } : c
    );
    saveCustomers(updated);

    const refreshed = customers.find((c) => c.id === customerId);
    return {
      success: true,
      message: `Customer ${updates.name || target.name} updated successfully.`,
      customer: refreshed ? { ...refreshed, ...updates } : undefined,
    };
  };

  const addInstallation = (customerId: string, data: AddInstallationInput) => {
    const customer = baseCustomers.find((c) => c.id === customerId);
    if (!customer) {
      return { success: false, message: 'Customer not found.' };
    }

    const newInstallation: SolarInstallation = {
      ...data,
      id: `inst_${Date.now()}`,
      customerId,
    };

    saveInstallations([newInstallation, ...installations]);

    return {
      success: true,
      message: `Installation "${newInstallation.systemName}" added for ${customer.name}.`,
      installation: newInstallation,
    };
  };

  const updateInstallation = (installationId: string, updates: UpdateInstallationInput) => {
    const target = installations.find((inst) => inst.id === installationId);
    if (!target) {
      return { success: false, message: 'Installation not found.' };
    }

    const updatedInstallation: SolarInstallation = { ...target, ...updates };
    const updated = installations.map((inst) =>
      inst.id === installationId ? updatedInstallation : inst
    );
    saveInstallations(updated);

    return {
      success: true,
      message: `Installation "${updatedInstallation.systemName}" updated successfully.`,
      installation: updatedInstallation,
    };
  };

  return (
    <CustomerContext.Provider
      value={{
        customers,
        installations,
        getCustomerById,
        getCustomerTickets,
        getCustomerInstallations,
        addCustomer,
        updateCustomer,
        addInstallation,
        updateInstallation,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
};
