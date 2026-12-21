import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthSession } from '../types';
import { DEMO_CREDENTIALS, MOCK_USERS } from '../mock/data';
import { AuthContext } from './auth-context';
import type { AuthContextType } from './auth-context';

const STORAGE_SESSION_KEY = 'sp_solar_auth_session';
const STORAGE_ROLE_KEY = 'sp_solar_role';

function loadStoredAdminSession(): AuthSession | null {
  try {
    const raw =
      localStorage.getItem(STORAGE_SESSION_KEY) ||
      sessionStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.user?.role === 'admin') {
      return parsed;
    }

    // Reject and clear any stale non-admin sessions
    localStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    localStorage.removeItem(STORAGE_ROLE_KEY);
  } catch {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
  }
  return null;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(loadStoredAdminSession);

  const login = ({
    identifier,
    password,
    rememberMe = true,
  }: {
    identifier: string;
    password: string;
    rememberMe?: boolean;
  }): { success: boolean; error?: string } => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();

    const adminCred = DEMO_CREDENTIALS.admin;
    const isAdminMatch =
      (adminCred.email.toLowerCase() === cleanId ||
        adminCred.username.toLowerCase() === cleanId) &&
      adminCred.password === cleanPass;

    if (!isAdminMatch) {
      // Provide clear guidance if a non-admin demo account is entered
      const isFieldOrSalesAccount = (['technician', 'salesperson'] as const).some((r) => {
        const cred = DEMO_CREDENTIALS[r];
        return (
          cred &&
          (cred.email.toLowerCase() === cleanId || cred.username.toLowerCase() === cleanId)
        );
      });

      if (isFieldOrSalesAccount) {
        return {
          success: false,
          error:
            'This web portal is restricted to Admin users. Technicians and Salespeople should sign in using the SP Solar Solutions mobile application.',
        };
      }

      return {
        success: false,
        error: 'Invalid Admin credentials. Please check your email/username and password.',
      };
    }

    const adminUser = MOCK_USERS.admin;
    const newSession: AuthSession = {
      user: adminUser,
      token: `demo_jwt_${adminUser.id}`,
      rememberMe,
      loginTime: new Date().toISOString(),
    };

    setSession(newSession);

    if (rememberMe) {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(newSession));
      sessionStorage.removeItem(STORAGE_SESSION_KEY);
    } else {
      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(newSession));
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }
    localStorage.setItem(STORAGE_ROLE_KEY, 'admin');

    return { success: true };
  };

  const logout = () => {
    setSession(null);
    localStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    localStorage.removeItem(STORAGE_ROLE_KEY);
  };

  const isAdminSession = session?.user?.role === 'admin';

  const value: AuthContextType = {
    user: isAdminSession ? session.user : null,
    role: isAdminSession ? 'admin' : null,
    isAuthenticated: isAdminSession,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
