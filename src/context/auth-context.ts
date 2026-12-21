import { createContext } from 'react';
import type { User } from '../types';
import type { UserRole } from '../theme/tokens';

export interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  login: (params: { identifier: string; password: string; rememberMe?: boolean }) => {
    success: boolean;
    error?: string;
  };
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
