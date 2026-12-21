import React, { useState, useMemo } from 'react';
import type { ReactNode } from 'react';
import type {
  TeamMember,
  SalespersonSummary,
  EmployeeStatus,
} from '../types';
import { MOCK_SALESPEOPLE } from '../mock/data';
import { useTickets } from './useTickets';
import { useLeads } from './useLeads';
import { TeamContext } from './team-context';
import type { AddTeamMemberInput, UpdateTeamMemberInput } from './team-context';

const SALESPEOPLE_STORAGE_KEY = 'sp_solar_salespeople_state';

export const TeamProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { technicians, tickets, addTechnician, updateTechnician } = useTickets();
  const { leads } = useLeads();

  const [salespeople, setSalespeople] = useState<SalespersonSummary[]>(() => {
    try {
      const stored = sessionStorage.getItem(SALESPEOPLE_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as SalespersonSummary[];
      }
    } catch {
      // Fallback
    }
    return MOCK_SALESPEOPLE;
  });

  const saveSalespeople = (updated: SalespersonSummary[]) => {
    setSalespeople(updated);
    try {
      sessionStorage.setItem(SALESPEOPLE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Storage fallback
    }
  };

  // Build unified team members list dynamically
  const teamMembers: TeamMember[] = useMemo(() => {
    // 1. Technicians mapped to TeamMember
    const techMembers: TeamMember[] = technicians.map((tech) => {
      const liveActiveTickets = tickets.filter(
        (t) =>
          t.assignedTechnician === tech.name &&
          t.status !== 'resolved' &&
          t.status !== 'closed' &&
          t.status !== 'cancelled'
      ).length;

      return {
        id: tech.id,
        employeeId: tech.employeeId || `EMP-TC-${tech.id.replace(/\D/g, '').padStart(3, '0') || '001'}`,
        name: tech.name,
        role: 'technician',
        phone: tech.phone,
        email: tech.email || `${tech.name.toLowerCase().replace(/\s+/g, '.')}@spsolar.in`,
        location: tech.zone,
        status: tech.employmentStatus || (tech.status === 'unavailable' ? 'inactive' : 'active'),
        skills: tech.skills || ['Solar Panel'],
        specialization: tech.specialization,
        availability: tech.status,
        maxCapacity: tech.maxCapacity ?? 5,
        rating: tech.rating ?? 4.7,
        avgResolutionHours: tech.avgResolutionHours ?? 4.2,
        activeTicketsCount: liveActiveTickets,
        completedTicketsCount: tech.completedTicketsCount || 0,
        joinedDate: tech.joinedAt,
        demoLogin: tech.demoLogin,
      };
    });

    // 2. Salespeople mapped to TeamMember
    const salesMembers: TeamMember[] = salespeople.map((sp) => {
      const spLeads = leads.filter((l) => l.assignedSalesperson === sp.name);
      const liveActiveLeads = spLeads.filter(
        (l) => l.status !== 'won' && l.status !== 'lost' && l.status !== 'rejected'
      ).length;

      const liveWonLeads = spLeads.filter((l) => l.status === 'won').length;

      return {
        id: sp.id,
        employeeId: sp.employeeId || `EMP-SP-${sp.id.replace(/\D/g, '').padStart(3, '0') || '001'}`,
        name: sp.name,
        role: 'salesperson',
        phone: sp.phone,
        email: sp.email,
        location: sp.salesRegion,
        status: sp.status || 'active',
        accountStatus: sp.accountStatus || (sp.status === 'inactive' ? 'inactive' : 'active'),
        activeLeadsCount: liveActiveLeads,
        wonLeadsCount: liveWonLeads,
        totalLeadsCount: spLeads.length,
        monthlyRevenueInr: sp.monthlyRevenueInr ?? 0,
        monthlyTargetInr: sp.monthlyTargetInr ?? 0,
        joinedDate: sp.joinedDate || '2023-01-15',
        demoLogin: sp.demoLogin,
      };
    });

    return [...techMembers, ...salesMembers];
  }, [technicians, tickets, salespeople, leads]);

  const addTeamMember = (input: AddTeamMemberInput) => {
    const cleanPhone = input.phone.replace(/[\s\-+()]/g, '');
    const cleanEmail = input.email.trim().toLowerCase();

    // Check duplicate phone or email across all members
    const isDuplicate = teamMembers.some((m) => {
      const mPhone = m.phone.replace(/[\s\-+()]/g, '');
      const mEmail = m.email.trim().toLowerCase();
      return (cleanPhone && mPhone === cleanPhone) || (cleanEmail && mEmail === cleanEmail);
    });

    if (isDuplicate) {
      return {
        success: false,
        message: 'An employee with this contact phone or email address is already registered.',
      };
    }

    if (input.role === 'technician') {
      const nextTechSeq = technicians.length + 1;
      const res = addTechnician({
        employeeId: `EMP-TC-${String(nextTechSeq).padStart(3, '0')}`,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        zone: input.location.trim(),
        skills: input.skills && input.skills.length > 0 ? input.skills : ['Solar Panel', 'Inverter'],
        status: 'available',
        employmentStatus: input.status || 'active',
      });

      if (!res.success || !res.technician) {
        return { success: false, message: res.message };
      }

      const newMember: TeamMember = {
        id: res.technician.id,
        employeeId: res.technician.employeeId || `EMP-TC-${String(nextTechSeq).padStart(3, '0')}`,
        name: res.technician.name,
        role: 'technician',
        phone: res.technician.phone,
        email: res.technician.email || '',
        location: res.technician.zone,
        status: res.technician.employmentStatus || 'active',
        skills: res.technician.skills,
        availability: res.technician.status,
        activeTicketsCount: 0,
        completedTicketsCount: 0,
      };

      return {
        success: true,
        message: `Technician ${input.name} successfully registered.`,
        member: newMember,
      };
    } else {
      // Salesperson
      const nextSalesSeq = salespeople.length + 1;
      const newSp: SalespersonSummary = {
        id: `usr_sales_${Date.now()}`,
        employeeId: `EMP-SP-${String(nextSalesSeq).padStart(3, '0')}`,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        salesRegion: input.location.trim(),
        status: input.status || 'active',
        activeLeadsCount: 0,
        wonLeadsCount: 0,
        joinedDate: new Date().toISOString().split('T')[0],
      };

      const updated = [...salespeople, newSp];
      saveSalespeople(updated);

      const newMember: TeamMember = {
        id: newSp.id,
        employeeId: newSp.employeeId,
        name: newSp.name,
        role: 'salesperson',
        phone: newSp.phone,
        email: newSp.email,
        location: newSp.salesRegion,
        status: newSp.status,
        activeLeadsCount: 0,
        wonLeadsCount: 0,
        joinedDate: newSp.joinedDate,
      };

      return {
        success: true,
        message: `Sales representative ${input.name} successfully added to the team.`,
        member: newMember,
      };
    }
  };

  const updateTeamMember = (id: string, updates: UpdateTeamMemberInput) => {
    const existing = teamMembers.find((m) => m.id === id);
    if (!existing) {
      return { success: false, message: 'Employee not found.' };
    }

    if (existing.role === 'technician') {
      const techUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) techUpdates.name = updates.name.trim();
      if (updates.phone !== undefined) techUpdates.phone = updates.phone.trim();
      if (updates.email !== undefined) techUpdates.email = updates.email.trim();
      if (updates.location !== undefined) techUpdates.zone = updates.location.trim();
      if (updates.skills !== undefined) techUpdates.skills = updates.skills;
      if (updates.specialization !== undefined) {
        techUpdates.specialization = updates.specialization.trim() || undefined;
      }
      if (updates.maxCapacity !== undefined) techUpdates.maxCapacity = updates.maxCapacity;
      if (updates.status !== undefined) {
        techUpdates.employmentStatus = updates.status;
      }
      if (updates.availability !== undefined) {
        techUpdates.status = updates.availability;
      }
      if ('demoLogin' in updates) {
        techUpdates.demoLogin = updates.demoLogin;
      }

      const res = updateTechnician(id, techUpdates);
      return {
        success: res.success,
        message: res.message,
        member: {
          ...existing,
          ...updates,
        },
      };
    } else {
      // Salesperson
      const updated = salespeople.map((sp) => {
        if (sp.id === id) {
          return {
            ...sp,
            name: updates.name !== undefined ? updates.name.trim() : sp.name,
            phone: updates.phone !== undefined ? updates.phone.trim() : sp.phone,
            email: updates.email !== undefined ? updates.email.trim() : sp.email,
            salesRegion: updates.location !== undefined ? updates.location.trim() : sp.salesRegion,
            status: updates.status !== undefined ? updates.status : sp.status,
            accountStatus:
              updates.accountStatus !== undefined ? updates.accountStatus : sp.accountStatus,
            monthlyRevenueInr:
              updates.monthlyRevenueInr !== undefined
                ? updates.monthlyRevenueInr
                : sp.monthlyRevenueInr,
            monthlyTargetInr:
              updates.monthlyTargetInr !== undefined
                ? updates.monthlyTargetInr
                : sp.monthlyTargetInr,
            demoLogin: 'demoLogin' in updates ? updates.demoLogin : sp.demoLogin,
          };
        }
        return sp;
      });

      saveSalespeople(updated);
      return {
        success: true,
        message: `Salesperson record for ${updates.name || existing.name} updated successfully.`,
        member: {
          ...existing,
          ...updates,
        },
      };
    }
  };

  const setMemberStatus = (id: string, status: EmployeeStatus) => {
    const member = teamMembers.find((m) => m.id === id);
    if (!member) {
      return { success: false, message: 'Employee not found.' };
    }

    let warning: string | undefined;

    if (member.role === 'technician') {
      if (status === 'inactive' && (member.activeTicketsCount || 0) > 0) {
        warning = `Technician ${member.name} has ${member.activeTicketsCount} active job assignment(s). Deactivating marks them unavailable for new dispatches, while active work orders remain assigned.`;
      }

      updateTechnician(id, {
        employmentStatus: status,
        status: status === 'inactive' ? 'unavailable' : 'available',
      });
    } else {
      if (status === 'inactive' && (member.activeLeadsCount || 0) > 0) {
        warning = `Sales representative ${member.name} manages ${member.activeLeadsCount} active commercial opportunity(ies). Deactivating restricts new pipeline assignments; current prospects remain attached until reassigned.`;
      }

      const updated = salespeople.map((sp) => (sp.id === id ? { ...sp, status } : sp));
      saveSalespeople(updated);
    }

    return {
      success: true,
      message: `Employee ${member.name} is now ${status === 'active' ? 'Active' : 'Inactive'}.`,
      warning,
    };
  };

  return (
    <TeamContext.Provider
      value={{
        teamMembers,
        technicians,
        salespeople,
        totalMembersCount: teamMembers.length,
        techniciansCount: technicians.length,
        salespeopleCount: salespeople.length,
        addTeamMember,
        updateTeamMember,
        setMemberStatus,
      }}
    >
      {children}
    </TeamContext.Provider>
  );
};
