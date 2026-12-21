import { createContext } from 'react';
import type {
  TeamMember,
  TechnicianSummary,
  SalespersonSummary,
  SalespersonAccountStatus,
  EmployeeRole,
  EmployeeStatus,
  TicketCategory,
  TechnicianAvailability,
  DemoLoginDetails,
} from '../types';

export interface AddTeamMemberInput {
  name: string;
  role: EmployeeRole;
  phone: string;
  email: string;
  location: string;
  status?: EmployeeStatus;
  skills?: TicketCategory[];
}

export interface UpdateTeamMemberInput {
  name?: string;
  phone?: string;
  email?: string;
  location?: string;
  skills?: TicketCategory[];
  specialization?: string;
  maxCapacity?: number;
  status?: EmployeeStatus;
  accountStatus?: SalespersonAccountStatus;
  availability?: TechnicianAvailability;
  monthlyRevenueInr?: number;
  monthlyTargetInr?: number;
  demoLogin?: DemoLoginDetails;
}

export interface TeamContextType {
  teamMembers: TeamMember[];
  technicians: TechnicianSummary[];
  salespeople: SalespersonSummary[];
  totalMembersCount: number;
  techniciansCount: number;
  salespeopleCount: number;
  addTeamMember: (data: AddTeamMemberInput) => {
    success: boolean;
    message: string;
    member?: TeamMember;
  };
  updateTeamMember: (id: string, updates: UpdateTeamMemberInput) => {
    success: boolean;
    message: string;
    member?: TeamMember;
  };
  setMemberStatus: (id: string, status: EmployeeStatus) => {
    success: boolean;
    message: string;
    warning?: string;
  };
}

export const TeamContext = createContext<TeamContextType | undefined>(undefined);
