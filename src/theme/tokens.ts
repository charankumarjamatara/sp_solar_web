/**
 * Centralized Design Tokens & Brand Identity for SP Solar Solutions
 */

export const BRAND_COLORS = {
  navy: '#001735',
  navyDark: '#001126',
  gold: '#DDA746',
  goldLight: '#F2C66D',
  white: '#FFFFFF',
  bg: '#F5F6F8',
  textPrimary: '#001735',
  textSecondary: '#667085',
  border: '#EAECF0',
  // Operational alert / status accents
  statusSuccess: '#16A34A',
  statusWarning: '#D97706',
  statusDanger: '#DC2626',
  statusInfo: '#0284C7',
} as const;

export const TYPOGRAPHY = {
  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  heading1: 'text-xl sm:text-2xl font-bold tracking-tight text-[#172033]',
  heading2: 'text-base sm:text-lg font-semibold tracking-tight text-[#172033]',
  heading3: 'text-sm sm:text-base font-semibold text-[#172033]',
  body: 'text-sm text-[#172033] leading-relaxed',
  bodySecondary: 'text-xs text-[#667085] leading-normal',
  caption: 'text-[11px] text-[#667085]',
  label: 'text-xs font-semibold text-[#172033]',
} as const;

export const LAYOUT_TOKENS = {
  maxWidth: 'max-w-7xl',
  cardRadius: 'rounded-xl',
  cardBorder: 'border border-[#E4E7EC]',
  cardBg: 'bg-white',
  pageBg: 'bg-[#F7F8FA]',
} as const;

export type UserRole = 'admin' | 'technician' | 'salesperson';

export interface RoleConfig {
  id: UserRole;
  title: string;
  portalName: string;
  badgeLabel: string;
  baseRoute: string;
}

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  admin: {
    id: 'admin',
    title: 'Admin Operations',
    portalName: 'Admin Panel',
    badgeLabel: 'Operations HQ',
    baseRoute: '/admin/dashboard',
  },
  technician: {
    id: 'technician',
    title: 'Field Services',
    portalName: 'Technician Portal',
    badgeLabel: 'Field Operations',
    baseRoute: '/technician/dashboard',
  },
  salesperson: {
    id: 'salesperson',
    title: 'Commercial & Sales',
    portalName: 'Salesperson Portal',
    badgeLabel: 'Sales Pipeline',
    baseRoute: '/salesperson/dashboard',
  },
};
