import {
  LayoutDashboard,
  Ticket,
  Building2,
  Wrench,
  Users,
  FileText,
  Target,
} from 'lucide-react';
import type { NavigationItem } from '../../types';

export const ADMIN_NAVIGATION: NavigationItem[] = [
  {
    name: 'Dashboard',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Tickets',
    href: '/admin/tickets',
    icon: Ticket,
  },
  {
    name: 'Customers',
    href: '/admin/customers',
    icon: Building2,
  },
  {
    name: 'Technicians',
    href: '/admin/technicians',
    icon: Wrench,
  },
  {
    name: 'Leads',
    href: '/admin/leads',
    icon: Target,
  },
  {
    name: 'Team',
    href: '/admin/team',
    icon: Users,
  },
  {
    name: 'Reports',
    href: '/admin/reports',
    icon: FileText,
  },
];
